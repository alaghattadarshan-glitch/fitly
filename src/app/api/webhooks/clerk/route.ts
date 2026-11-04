/**
 * FITLY Clerk Webhook Endpoint
 *
 * Receives and processes real-time user lifecycle events from Clerk:
 * - user.created: Creates initial FITLY profile in Neon
 * - user.updated: Syncs email, full name, or profile picture changes
 * - user.deleted: Purges user data in compliance with GDPR
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyClerkWebhookSignature } from "@/lib/auth/clerk";
import { userRepository } from "@/lib/db/repositories/userRepository";
import { measurementRepository } from "@/lib/db/repositories/measurementRepository";
import { personalizationRepository } from "@/lib/db/repositories/personalizationRepository";
import { logger } from "@/lib/observability/logger";

// In-memory LRU set for duplicate webhook event deduplication
const processedSvixIds = new Set<string>();

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const svixId = request.headers.get("svix-id") || "";
    const svixTimestamp = request.headers.get("svix-timestamp") || "";
    const svixSignature = request.headers.get("svix-signature") || "";

    // Idempotency: Return early if this exact webhook was already processed
    if (svixId && processedSvixIds.has(svixId)) {
      logger.info("Duplicate Clerk webhook ignored idempotently", { svixId });
      return NextResponse.json({ success: true, duplicate: true }, { status: 200 });
    }

    // In test or development without CLERK_WEBHOOK_SECRET, warn but do not crash
    if (process.env.CLERK_WEBHOOK_SECRET) {
      const isValid = verifyClerkWebhookSignature({
        payload: rawBody,
        svixId,
        svixTimestamp,
        svixSignature,
      });

      if (!isValid) {
        logger.warn("Unauthorized Clerk webhook attempt rejected");
        return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
      }
    }

    if (svixId) {
      processedSvixIds.add(svixId);
      if (processedSvixIds.size > 1000) {
        const first = processedSvixIds.values().next().value;
        if (first) processedSvixIds.delete(first);
      }
    }

    const event = JSON.parse(rawBody);
    const eventType = event.type;
    const data = event.data;

    logger.info("Received Clerk webhook event", { eventType, userId: data?.id });

    switch (eventType) {
      case "user.created":
      case "user.updated": {
        const clerkUserId = data.id;
        const emailObj = data.email_addresses?.find(
          (e: { id: string; email_address: string; verification?: { status: string } }) =>
            e.id === data.primary_email_address_id
        ) || data.email_addresses?.[0];
        const isEmailVerified = emailObj?.verification?.status === "verified";
        const primaryEmail = emailObj?.email_address || null;

        const fullName = [data.first_name, data.last_name].filter(Boolean).join(" ") || null;
        const avatarUrl = data.image_url || null;

        await userRepository.upsertProfileFromClerk({
          clerkUserId,
          email: primaryEmail,
          fullName,
          avatarUrl,
          isEmailVerified,
        });
        break;
      }

      case "user.deleted": {
        const clerkUserId = data.id;
        const profile = await userRepository.getProfileByClerkId(clerkUserId);
        if (profile) {
          // Cascade deletion of private biometric data and profile
          await measurementRepository.deleteMeasurementsByUserId(profile.id);
          await personalizationRepository.anonymizeUserFeedback(profile.id);
          await userRepository.deleteProfileCascade(profile.id);
          logger.info("Clerk user deletion handled, biometric data purged", { clerkUserId, profileId: profile.id });
        }
        break;
      }

      default:
        logger.info("Unhandled Clerk webhook event type ignored", { eventType });
    }

    return NextResponse.json({ success: true, processed: true }, { status: 200 });
  } catch (error) {
    logger.error("Error processing Clerk webhook", { error: String(error) });
    return NextResponse.json({ error: "Internal processing error" }, { status: 500 });
  }
}

