"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { userRepository } from "@/lib/db/repositories/userRepository";
import {
  clearSessionCookie,
  getLocalSessionProfile,
  hashPassword,
  setSessionCookie,
  validateUsername,
  verifyPassword,
} from "@/lib/auth/localSession";
import { validatePassword } from "@/lib/utils";
import { authRateLimiter } from "@/lib/security/rateLimiter";

export interface AuthActionResult {
  success: boolean;
  error?: string;
  redirectTo?: string;
}

export async function registerWithUsernameAction(input: {
  username: string;
  password: string;
  confirmPassword: string;
  agreeTerms: boolean;
}): Promise<AuthActionResult> {
  const rate = await authRateLimiter.check(`register:${input.username.trim().toLowerCase().slice(0, 20)}`);
  if (!rate.isAllowed) {
    return {
      success: false,
      error: "Too many registration attempts. Please wait a minute and try again.",
    };
  }

  const usernameCheck = validateUsername(input.username);
  if (!usernameCheck.isValid) {
    return { success: false, error: usernameCheck.error };
  }

  const pwdCheck = validatePassword(input.password);
  if (!pwdCheck.isValid) {
    return {
      success: false,
      error: "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.",
    };
  }

  if (input.password !== input.confirmPassword) {
    return { success: false, error: "Passwords do not match." };
  }

  if (!input.agreeTerms) {
    return { success: false, error: "You must agree to the Terms and Privacy Policy." };
  }

  const existing = await userRepository.getProfileByUsername(input.username);
  if (existing) {
    return {
      success: false,
      error: "That name/username is already taken. Please choose a different one.",
    };
  }

  const passwordHash = hashPassword(input.password);
  const profile = await userRepository.createUsernameUser({
    username: input.username,
    fullName: input.username.trim(),
    passwordHash,
  });

  await setSessionCookie(profile.id, profile.username || input.username.trim().toLowerCase());
  return { success: true, redirectTo: "/dashboard/body-profile/edit" };
}

export async function loginWithUsernameAction(input: {
  username: string;
  password: string;
  redirectTo?: string | null;
}): Promise<AuthActionResult> {
  const normalized = input.username.trim().toLowerCase();
  const rate = await authRateLimiter.check(`login:${normalized.slice(0, 24) || "anon"}`);
  if (!rate.isAllowed) {
    return {
      success: false,
      error: "Too many sign-in attempts. Please wait a minute before trying again.",
    };
  }

  if (!normalized || !input.password) {
    return { success: false, error: "Please enter both your name/username and password." };
  }

  const profile = await userRepository.getProfileByUsername(normalized);
  const passwordValid = verifyPassword(input.password, profile?.password_hash);

  // Never reveal whether a username exists
  if (!profile || !passwordValid) {
    return {
      success: false,
      error: "Invalid name/username or password.",
    };
  }

  await setSessionCookie(profile.id, profile.username || normalized);
  const target =
    input.redirectTo && input.redirectTo.startsWith("/") && !input.redirectTo.startsWith("//")
      ? input.redirectTo
      : "/dashboard";
  return { success: true, redirectTo: target };
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}): Promise<AuthActionResult> {
  const profile = await getLocalSessionProfile();
  if (!profile) {
    return { success: false, error: "You must be signed in to change your password." };
  }

  if (!verifyPassword(input.currentPassword, profile.password_hash)) {
    return { success: false, error: "Current password is incorrect." };
  }

  const pwdCheck = validatePassword(input.newPassword);
  if (!pwdCheck.isValid) {
    return {
      success: false,
      error: "New password does not meet security requirements.",
    };
  }

  if (input.newPassword !== input.confirmNewPassword) {
    return { success: false, error: "New passwords do not match." };
  }

  const nextHash = hashPassword(input.newPassword);
  await userRepository.updatePasswordHash(profile.id, nextHash);
  return { success: true };
}

export async function signOutAction() {
  await clearSessionCookie();
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore if Supabase is not active
  }
  redirect("/login");
}
