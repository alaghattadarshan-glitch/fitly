/**
 * FITLY Clerk Authentication & Identity Resolution Layer
 *
 * Integrates @clerk/nextjs with FITLY's domain user repository.
 * Handles Clerk User ID <-> FITLY Database Profile mapping.
 */

import { auth, currentUser } from "@clerk/nextjs/server";
import { userRepository } from "@/lib/db/repositories/userRepository";
import { getLocalSessionProfile } from "@/lib/auth/localSession";
import { ProfileRow } from "@/lib/db/schema";
import { logger } from "@/lib/observability/logger";
import crypto from "crypto";

export interface AuthenticatedUser {
  userId: string; // Internal FITLY UUID
  clerkUserId: string;
  email: string | null;
  fullName: string | null;
  role: "shopper" | "brand_member" | "admin";
  profile: ProfileRow;
}

export function isClerkConfigured(): boolean {
  const pubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;
  return Boolean(
    pubKey &&
    secretKey &&
    !pubKey.includes("placeholder") &&
    !pubKey.includes("your-") &&
    !secretKey.includes("placeholder") &&
    !secretKey.includes("your-")
  );
}

/**
 * Resolves current authenticated user from Clerk session and maps to FITLY profile.
 * Gracefully returns null if unauthenticated or Clerk is unconfigured in test mode.
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  // 1. Check signed Name + Password session cookie first
  const localProfile = await getLocalSessionProfile();
  if (localProfile) {
    return {
      userId: localProfile.id,
      clerkUserId: localProfile.clerk_user_id || localProfile.username || localProfile.id,
      email: localProfile.email,
      fullName: localProfile.full_name || localProfile.username || null,
      role: localProfile.role,
      profile: localProfile,
    };
  }

  if (!isClerkConfigured()) {
    // Unconfigured environment (e.g. offline tests or local development without Clerk)
    return null;
  }

  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return null;
    }

    // Check if user already exists in FITLY database
    let profile = await userRepository.getProfileByClerkId(clerkUserId);

    if (!profile) {
      // Just-in-time synchronization with Clerk user details
      const user = await currentUser();
      const emailObj = user?.emailAddresses?.find(
        (e) => e.id === user.primaryEmailAddressId
      ) || user?.emailAddresses?.[0];
      const isEmailVerified = emailObj?.verification?.status === "verified";
      const primaryEmail = emailObj?.emailAddress || null;

      const fullName = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || null : null;
      const avatarUrl = user?.imageUrl || null;

      profile = await userRepository.upsertProfileFromClerk({
        clerkUserId,
        email: primaryEmail,
        fullName,
        avatarUrl,
        isEmailVerified,
      });
    }

    return {
      userId: profile.id,
      clerkUserId,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role,
      profile,
    };
  } catch (error) {
    logger.warn("Failed to resolve Clerk user session", { error: String(error) });
    return null;
  }
}

/**
 * Requires an authenticated user session, throwing an error if absent.
 */
export async function requireCurrentUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED: An active authentication session is required.");
  }
  return user;
}

/**
 * Verifies webhook signatures dispatched by Clerk (Svix format: svix-id, svix-timestamp, svix-signature).
 */
export function verifyClerkWebhookSignature(params: {
  payload: string;
  svixId: string;
  svixTimestamp: string;
  svixSignature: string;
  secret?: string;
}): boolean {
  const { payload, svixId, svixTimestamp, svixSignature, secret } = params;
  const webhookSecret = secret || process.env.CLERK_WEBHOOK_SECRET;

  if (!webhookSecret || !svixId || !svixTimestamp || !svixSignature) {
    return false;
  }

  try {
    // Check timestamp drift (5 minute tolerance)
    const timestampSec = parseInt(svixTimestamp, 10);
    const nowSec = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSec - timestampSec) > 300) {
      logger.warn("Clerk webhook timestamp exceeded 5 minute drift tolerance");
      return false;
    }

    // Clean secret prefix if provided as 'whsec_...'
    const cleanSecret = webhookSecret.startsWith("whsec_")
      ? webhookSecret.substring(6)
      : webhookSecret;

    const secretBytes = Buffer.from(cleanSecret, "base64");
    const toSign = `${svixId}.${svixTimestamp}.${payload}`;
    const expectedSignature = crypto
      .createHmac("sha256", secretBytes)
      .update(toSign)
      .digest("base64");

    // svix-signature may contain multiple signatures separated by spaces (v1,v1,...)
    const passedSignatures = svixSignature.split(" ").map((s) => {
      const parts = s.split(",");
      return parts.length > 1 ? parts[1] : parts[0];
    });

    return passedSignatures.some((sig) => {
      try {
        return crypto.timingSafeEqual(
          Buffer.from(sig, "base64"),
          Buffer.from(expectedSignature, "base64")
        );
      } catch {
        return false;
      }
    });
  } catch (err) {
    logger.error("Clerk webhook signature verification error", { error: String(err) });
    return false;
  }
}

