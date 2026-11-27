/**
 * FITLY User & Profile Repository
 *
 * Handles user profiles, Clerk identity mapping, and account lifecycles.
 */

import { query, isNeonConfigured } from "../client";
import { ProfileRow } from "../schema";
import { logger } from "@/lib/observability/logger";

// In-memory fallback cache for local dev / offline tests
const inMemoryProfiles = new Map<string, ProfileRow>();

export const userRepository = {
  async getProfileById(id: string): Promise<ProfileRow | null> {
    if (isNeonConfigured()) {
      const rows = await query<ProfileRow>(
        `SELECT * FROM public.profiles WHERE id = $1 LIMIT 1`,
        [id]
      );
      return rows[0] || null;
    }
    return inMemoryProfiles.get(id) || null;
  },

  async getProfileByClerkId(clerkUserId: string): Promise<ProfileRow | null> {
    if (isNeonConfigured()) {
      const rows = await query<ProfileRow>(
        `SELECT * FROM public.profiles WHERE clerk_user_id = $1 LIMIT 1`,
        [clerkUserId]
      );
      return rows[0] || null;
    }
    for (const p of inMemoryProfiles.values()) {
      if (p.clerk_user_id === clerkUserId) return p;
    }
    return null;
  },

  async getProfileByUsername(username: string): Promise<ProfileRow | null> {
    const normalized = username.trim().toLowerCase();
    if (isNeonConfigured()) {
      const rows = await query<ProfileRow>(
        `SELECT * FROM public.profiles WHERE LOWER(username) = $1 LIMIT 1`,
        [normalized]
      );
      return rows[0] || null;
    }
    for (const p of inMemoryProfiles.values()) {
      if ((p.username || "").toLowerCase() === normalized) return p;
    }
    return null;
  },

  async createUsernameUser(params: {
    username: string;
    fullName: string;
    passwordHash: string;
  }): Promise<ProfileRow> {
    const normalized = params.username.trim().toLowerCase();
    if (isNeonConfigured()) {
      const rows = await query<ProfileRow>(
        `INSERT INTO public.profiles (username, full_name, password_hash, role, onboarding_completed)
         VALUES ($1, $2, $3, 'shopper', true)
         RETURNING *`,
        [normalized, params.fullName.trim(), params.passwordHash]
      );
      return rows[0];
    }

    const id = `usr_${Math.random().toString(36).substring(2, 10)}`;
    const now = new Date().toISOString();
    const profile: ProfileRow = {
      id,
      clerk_user_id: null,
      username: normalized,
      password_hash: params.passwordHash,
      email: null,
      full_name: params.fullName.trim(),
      avatar_url: null,
      role: "shopper",
      gender_preference: null,
      country: null,
      measurement_unit: "cm",
      shopping_preferences: [],
      fit_preferences: [],
      onboarding_completed: true,
      created_at: now,
      updated_at: now,
    };
    inMemoryProfiles.set(id, profile);
    return profile;
  },

  async updatePasswordHash(userId: string, passwordHash: string): Promise<boolean> {
    if (isNeonConfigured()) {
      await query(
        `UPDATE public.profiles SET password_hash = $1, updated_at = now() WHERE id = $2`,
        [passwordHash, userId]
      );
      return true;
    }
    const p = inMemoryProfiles.get(userId);
    if (!p) return false;
    p.password_hash = passwordHash;
    p.updated_at = new Date().toISOString();
    return true;
  },

  async upsertProfileFromClerk(params: {
    clerkUserId: string;
    email?: string | null;
    fullName?: string | null;
    avatarUrl?: string | null;
    isEmailVerified?: boolean;
  }): Promise<ProfileRow> {
    const { clerkUserId, email = null, fullName = null, avatarUrl = null, isEmailVerified } = params;
    const canLinkExistingAccount = isEmailVerified === true;
    const shouldStoreEmail = isEmailVerified !== false;
    const effectiveEmail = shouldStoreEmail ? email : null;

    if (isNeonConfigured()) {
      // Security Check: Only link existing profile by email if email is verified
      if (email && canLinkExistingAccount) {
        const existingByEmail = await query<ProfileRow>(
          `SELECT * FROM public.profiles WHERE email = $1 AND clerk_user_id IS NULL LIMIT 1`,
          [email]
        );
        if (existingByEmail[0]) {
          const linked = await query<ProfileRow>(
            `UPDATE public.profiles 
             SET clerk_user_id = $1, full_name = COALESCE(full_name, $2), avatar_url = COALESCE(avatar_url, $3), updated_at = now()
             WHERE id = $4
             RETURNING *`,
            [clerkUserId, fullName, avatarUrl, existingByEmail[0].id]
          );
          return linked[0];
        }
      }

      const rows = await query<ProfileRow>(
        `INSERT INTO public.profiles (clerk_user_id, email, full_name, avatar_url, updated_at)
         VALUES ($1, $2, $3, $4, now())
         ON CONFLICT (clerk_user_id) 
         DO UPDATE SET 
           email = CASE WHEN $5 = true THEN EXCLUDED.email ELSE public.profiles.email END,
           full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
           avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
           updated_at = now()
         RETURNING *`,
        [clerkUserId, effectiveEmail, fullName, avatarUrl, shouldStoreEmail]
      );
      return rows[0];
    }

    // In-memory fallback
    let profile = await this.getProfileByClerkId(clerkUserId);
    if (!profile && email && canLinkExistingAccount) {
      // Find existing unlinked profile by email
      for (const p of inMemoryProfiles.values()) {
        if (p.email === email && !p.clerk_user_id) {
          p.clerk_user_id = clerkUserId;
          profile = p;
          break;
        }
      }
    }

    if (profile) {
      if (shouldStoreEmail && email) profile.email = email;
      profile.full_name = fullName || profile.full_name;
      profile.avatar_url = avatarUrl || profile.avatar_url;
      profile.updated_at = new Date().toISOString();
    } else {
      const id = `usr_${Math.random().toString(36).substring(2, 10)}`;
      profile = {
        id,
        clerk_user_id: clerkUserId,
        email: effectiveEmail,
        full_name: fullName || null,
        avatar_url: avatarUrl || null,
        role: "shopper",
        gender_preference: null,
        country: null,
        measurement_unit: "cm",
        shopping_preferences: [],
        fit_preferences: [],
        onboarding_completed: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      inMemoryProfiles.set(id, profile);
    }
    return profile;
  },

  async updateProfile(id: string, updates: Partial<ProfileRow>): Promise<ProfileRow | null> {
    if (isNeonConfigured()) {
      const fields: string[] = [];
      const values: unknown[] = [];
      let index = 1;

      for (const [key, val] of Object.entries(updates)) {
        if (key !== "id" && key !== "created_at") {
          fields.push(`${key} = $${index}`);
          values.push(val);
          index++;
        }
      }

      if (fields.length === 0) return this.getProfileById(id);

      values.push(id);
      const rows = await query<ProfileRow>(
        `UPDATE public.profiles SET ${fields.join(", ")}, updated_at = now() WHERE id = $${index} RETURNING *`,
        values
      );
      return rows[0] || null;
    }

    const profile = inMemoryProfiles.get(id);
    if (!profile) return null;
    Object.assign(profile, updates, { updated_at: new Date().toISOString() });
    return profile;
  },

  async deleteProfileCascade(id: string): Promise<boolean> {
    if (isNeonConfigured()) {
      try {
        await query(`DELETE FROM public.profiles WHERE id = $1`, [id]);
        return true;
      } catch (err) {
        logger.error("Failed to delete user profile from Neon", { id, error: String(err) });
        return false;
      }
    }

    inMemoryProfiles.delete(id);
    return true;
  },

  clearMemory() {
    inMemoryProfiles.clear();
  },
};

