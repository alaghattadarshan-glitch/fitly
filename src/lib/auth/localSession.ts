/**
 * FITLY Secure Local Username + Password Session Layer
 *
 * Uses Node.js built-in crypto.scryptSync (per-user 16-byte random salt)
 * and HMAC-SHA256 signed HTTP-only cookies. Never stores plaintext passwords
 * and never logs credentials or body measurements.
 */

import crypto from "crypto";
import { cookies } from "next/headers";
import { userRepository } from "@/lib/db/repositories/userRepository";
import { ProfileRow } from "@/lib/db/schema";

export const SESSION_COOKIE_NAME = "fitly_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

/**
 * Demo Authentication Mode is enabled ONLY when FITLY_AUTH_MODE=demo
 * and NEVER automatically in production.
 */
export function isDemoAuthEnabled(): boolean {
  if (process.env.NODE_ENV === "production") {
    return process.env.FITLY_AUTH_MODE === "demo" && process.env.ALLOW_DEMO_AUTH_IN_PROD === "true";
  }
  return process.env.FITLY_AUTH_MODE === "demo";
}

export function deriveUsernameFromFullName(fullName: string): string {
  return fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_.-]/g, "")
    .replace(/\s+/g, "_");
}

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "fitly-local-dev-session-signing-key-change-in-prod"
  );
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(raw: string): { isValid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 30) {
    return { isValid: false, error: "Name / Username must be between 3 and 30 characters." };
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(trimmed)) {
    return {
      isValid: false,
      error: "Name / Username may only contain letters, numbers, underscores, dots, or hyphens.",
    };
  }
  return { isValid: true };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.startsWith("scrypt$")) {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [, salt, hexHash] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function signSessionToken(userId: string, username: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ sub: userId, usr: username, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { userId: string; username: string } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: string;
      usr?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { userId: parsed.sub, username: parsed.usr || "" };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string, username: string): Promise<void> {
  const token = signSessionToken(userId, username);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getLocalSessionProfile(): Promise<ProfileRow | null> {
  if (!isDemoAuthEnabled()) {
    return null;
  }
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    const verified = verifySessionToken(token);
    if (!verified) return null;
    return await userRepository.getProfileById(verified.userId);
  } catch {
    return null;
  }
}
