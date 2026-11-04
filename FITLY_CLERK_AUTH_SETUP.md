# FITLY — Clerk Authentication Setup & Identity Resolution Guide

**Document Version:** 1.0.0  
**Stage:** 12.5 (Complete Backend Migration)  
**Date:** November 4, 2026  
**Status:** Validated  
**Architect:** Principal Security & Identity Architect

---

## 1. Overview & Strategy

FITLY integrates **Clerk** (`@clerk/nextjs`) to provide secure, modern user identity management for both consumer shoppers and enterprise brand portal users.

```mermaid
sequenceDiagram
    autonumber
    actor Shopper as Shopper / Brand Member
    participant Frontend as FITLY Next.js Frontend
    participant ClerkService as Clerk Identity Platform
    participant ServerAction as FITLY Server Actions
    participant NeonDB as Neon PostgreSQL

    Shopper->>Frontend: Click Sign In / Sign Up
    Frontend->>ClerkService: Authenticate (Passwordless, OAuth, Email/Pass)
    ClerkService-->>Frontend: Set session cookie (__session)
    Shopper->>ServerAction: Save Body Profile (saveBodyMeasurementsAction)
    ServerAction->>ClerkService: auth() / currentUser()
    ClerkService-->>ServerAction: clerkUserId: user_2Npx...
    ServerAction->>NeonDB: getProfileByClerkId(clerkUserId)
    alt Profile Missing (First Sign In)
        ServerAction->>NeonDB: upsertProfileFromClerk(clerkUserId, email, name)
    end
    ServerAction->>NeonDB: upsertMeasurements(profile.id, metricData)
    NeonDB-->>ServerAction: Success
    ServerAction-->>Frontend: 200 OK
```

---

## 2. Clerk Dashboard Setup

1. **Create Clerk Application:**
   - App Name: `FITLY`
   - Sign-in options: **Email + Verification Code**, **Google OAuth**, **Apple OAuth**.

2. **Retrieve API Keys:**
   - In Clerk Dashboard: Go to **API Keys**.
   - Copy **Publishable Key**: `pk_live_...` or `pk_test_...`
   - Copy **Secret Key**: `sk_live_...` or `sk_test_...`

3. **Configure Paths in Clerk:**
   - Sign in: `/login`
   - Sign up: `/signup`
   - After sign in: `/dashboard`
   - After sign up: `/onboarding`

4. **Configure Webhook Endpoint:**
   - In Clerk Dashboard: Go to **Webhooks** -> **Add Endpoint**.
   - Endpoint URL: `https://your-domain.com/api/webhooks/clerk`
   - Subscribed Events:
     - `user.created`
     - `user.updated`
     - `user.deleted`
   - Copy **Signing Secret** (`whsec_...`) and configure as `CLERK_WEBHOOK_SECRET`.

---

## 3. User Identity Mapping (`clerk_user_id` $\leftrightarrow$ `profiles.id`)

Clerk user IDs use the format `user_2Npx9...`.
FITLY's internal database uses UUIDs (`profiles.id`) to maintain referential integrity across the 21 database tables.

### Identity Resolver:
`src/lib/auth/clerk.ts` provides `getCurrentUser()`:
1. Calls `auth()` from `@clerk/nextjs/server`.
2. Resolves the Clerk user ID.
3. Looks up the `public.profiles` row where `clerk_user_id = clerkUserId`.
4. If the profile does not exist yet (e.g. just signed up), it automatically creates the profile row just-in-time using Clerk user metadata.
5. Returns `{ userId: profile.id, clerkUserId, email, fullName, role, profile }`.

---

## 4. Protected Routes & Middleware

Route protection is handled in `src/proxy.ts` / `src/lib/supabase/middleware.ts`:
- **Protected Paths:** `/dashboard/*`, `/onboarding`, `/brand-portal/*`, `/admin/*`.
- **Public Paths:** `/`, `/recommend/*`, `/find-my-size/*`, `/brands/*`, `/about`, `/privacy`, `/terms`.
- **Auth Routes:** `/login`, `/signup`.
- Unauthenticated requests to protected paths are redirected to `/login?redirect_to=<path>`.
- Authenticated requests to `/login` or `/signup` are automatically redirected to `/dashboard`.

