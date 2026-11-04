# FITLY — Universal Clothing Size & Fit Recommendation Platform

> **"One body. Every brand. The right fit."**

> [!IMPORTANT]
> **AI Coding Agent & Account Transfer Notice**: For a complete, audit-grade project handoff report detailing development history (Stages 1–6), database architecture, build status, and exact next steps for continuing development under a new Antigravity/Google account, consult [**`FITLY_PROJECT_HANDOFF.md`**](./FITLY_PROJECT_HANDOFF.md).

FITLY is a production-grade fashion technology platform engineered to permanently eliminate clothing size guesswork. Users enter their body measurements once to create an encrypted universal silhouette profile, and the platform computes the exact clothing size across different fashion brands such as **Zara, H&M, Nike, Adidas, Uniqlo, Levi's, COS**, and premier global retailers.

---

## 🏛️ Architecture & Technology Stack

- **Framework**: Next.js 16 (App Router with Turbopack)
- **Language**: TypeScript 5 (Strict Mode)
- **Styling**: Tailwind CSS v4 with bespoke editorial fashion design system
- **Typography**: Editorial Serif (`Playfair Display`) + Clean Sans (`Geist Sans` & `-apple-system`)
- **Icons**: Lucide Icons
- **Database & Authentication**: Supabase (PostgreSQL, Row Level Security, SSR Session Cookies)
- **Deployment Compatibility**: Vercel & Node.js edge/serverless runtime

---

## 🔐 Stage 2: Authentication & Onboarding Architecture

FITLY features a fully functional, secure authentication and onboarding system:

### 1. User Registration (`/signup`)
- Input validation: Full name, RFC-compliant email, secure password requirements.
- Password strength enforcement: Min 8 characters, uppercase, lowercase, number, and special character.
- Password visibility toggles.
- Anti-duplicate detection: Gracefully handles existing accounts without silent failures.
- Email verification requirement: Sends a verification link and presents an email verification screen with resend cooldown timer.
- Terms of Service & Privacy Policy agreement mandatory checkbox.

### 2. Login System (`/login`)
- Email & password sign-in with Supabase Auth.
- Session persistence via `@supabase/ssr` cookies.
- Detects unconfirmed email accounts and offers a 1-click resend confirmation link.
- Redirects authenticated users directly to their onboarding wizard (if incomplete) or dashboard.
- Password visibility toggle and error state banners.

### 3. Password Recovery Flow (`/forgot-password` & `/reset-password`)
- Request reset link with cooldown protection.
- Secure Auth callback handler (`/auth/callback`) to exchange auth tokens and route to password reset.
- Password update page with live strength checklist and confirmation matching.

### 4. User Onboarding Wizard (`/onboarding`)
- **Step 1 — Welcome**: "Let's find your perfect fit." (Explains the universal fit profile promise).
- **Step 2 — Personal Baseline**: First name, gender clothing preference (optional), country, and preferred unit system (CM / IN).
- **Step 3 — Shopping Categories**: Men's clothing, Women's clothing, Unisex & athleisure (multi-select).
- **Step 4 — Silhouette & Drape**: Slim fit, Regular fit, Relaxed fit, Oversized fit (multi-select with ease allowance specs).
- **Step 5 — Completion**: Summary review & "Build My Body Profile" CTA.
- Resumable state: Partially completed onboarding persists in Supabase so users resume seamlessly after logging in.
- Sets `onboarding_completed = true` in Supabase upon completion.

### 5. Authenticated Dashboard (`/dashboard`)
- Protected route validated on both server and client.
- Personalized welcome greeting using user's first name.
- Profile completion circular progress indicator.
- Universal Body Profile card with region, drape preference, and measurement units.
- Clearly labeled Stage 2 empty states for recommendations, shopping history, and saved brands.

### 6. Account & Silhouette Settings (`/dashboard/settings`)
- View verified email, user ID, member since date, and biometric vault status.
- Update full name, country, measurement unit, shopping categories, and fit preferences.
- Direct password change flow with strength validation.
- Secure sign-out action clearing Supabase session cookies.

---

## 🗄️ Database Architecture & Migrations

The database migration is located at:
`supabase/migrations/20261102000000_create_profiles.sql`

### Table Schema (`public.profiles`)
| Column | Type | Constraints / Defaults | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | Matches Auth user ID |
| `email` | `TEXT` | `NOT NULL` | User email address |
| `full_name` | `TEXT` | Nullable | User display name |
| `avatar_url` | `TEXT` | Nullable | Profile avatar URL |
| `gender_preference` | `TEXT` | `CHECK (menswear, womenswear, unisex)` | Department preference |
| `country` | `TEXT` | Nullable | Residence country for sizing standards |
| `measurement_unit` | `TEXT` | `DEFAULT 'cm' CHECK (cm, in)` | Metric or imperial |
| `shopping_preferences` | `TEXT[]` | `DEFAULT '{}'` | Array of clothing categories |
| `fit_preferences` | `TEXT[]` | `DEFAULT '{}'` | Array of drape preferences |
| `onboarding_completed` | `BOOLEAN` | `DEFAULT FALSE NOT NULL` | Flags wizard completion |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT now() NOT NULL` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `DEFAULT now() NOT NULL` | Auto-updated timestamp |

### Row Level Security (RLS) Policies
- `Users can read own profile`: `FOR SELECT USING (auth.uid() = id)`
- `Users can update own profile`: `FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id)`
- `Users can insert own profile`: `FOR INSERT WITH CHECK (auth.uid() = id)`

### Triggers & Security Definer Functions
- `handle_new_user()`: Secure trigger function on `auth.users AFTER INSERT` with `SET search_path = public, auth` that automatically initializes the `profiles` record safely handling duplicates.
- `handle_updated_at()`: Automatically refreshes `updated_at` before every update.

## 📐 Stage 3: Universal Body Measurement Profile System

FITLY's Universal Body Measurement Profile system provides the verified anatomical foundation for cross-brand size recommendations:

### 1. New Protected Routes
- **`/dashboard/body-profile`**: Main Body Profile Dashboard featuring dynamic completion score, active unit toggle (`cm` &harr; `in`), last update timestamp, interactive visual silhouette map, and complete dimensions breakdown cards.
- **`/dashboard/body-profile/edit`**: Polished 6-step measurement entry wizard with tailor preparation checklist, inline help triggers, automatic unit conversion, partial profile saving, and review screen.
- **`/dashboard/body-profile/history`**: Immutable version history displaying historical snapshots and delta comparisons (+/- neutral indicators) against active measurements.

### 2. Anatomical Dimensions Collected
- **Required Core Dimensions (70% Fit Impact)**:
  1. `Height` (50–260 cm / 19.7–102.4 in)
  2. `Chest circumference` (40–220 cm / 15.7–86.6 in)
  3. `Waist circumference` (40–220 cm / 15.7–86.6 in)
  4. `Hip circumference` (40–240 cm / 15.7–94.5 in)
  5. `Shoulder width` (20–90 cm / 7.9–35.4 in)
- **Additional Tailoring Dimensions (30% Fit Impact)**:
  6. `Neck circumference` (20–70 cm)
  7. `Upper arm circumference` (15–75 cm)
  8. `Sleeve length` (25–120 cm)
  9. `Inseam length` (25–130 cm)
  10. `Thigh circumference` (25–120 cm)
  11. `Outseam length` (35–170 cm)
- **Optional Biometric Context**:
  12. `Weight` (20–400 kg / 44–880 lbs) — Strictly optional biometric context; never substituted for garment circumference measurements.

### 3. Unit Conversion & Precision Engine
- Mathematical conversions: `1 in = 2.54 cm` and `1 kg = 2.2046226218 lbs`.
- Measurements are canonicalized and stored in metric (`cm` and `kg`) to prevent repeated rounding drift.
- Users can switch units at any moment across all views without altering original data.

### 4. Database Architecture & Audit Log
The Stage 3 migration is located at:
`supabase/migrations/20261102000001_create_body_measurements.sql`
- **`public.body_measurements`**: 1 active row per user with UNIQUE constraint on `user_id`, check constraints for physical bounds, and strict RLS (`auth.uid() = user_id`).
- **`public.body_measurement_history`**: Read-only historical snapshots table.
- **`handle_measurement_update` Trigger**: Automatic PostgreSQL trigger on `body_measurements BEFORE UPDATE` that safely snapshots previous values into `body_measurement_history` only when numeric values or units have changed.

---

## 📷 Stage 4: AI Body Scanner & Computer Vision System

FITLY's AI Body Scanner is a browser-native computer vision system engineered to detect anatomical landmarks, estimate supported body dimensions, and guide users through transparent fit calibration.

### 1. Computer Vision Architecture
- **Library**: Google MediaPipe Tasks Vision (`@mediapipe/tasks-vision` v1.2.0).
- **Execution Mode**: Real-time browser-side WebAssembly (`VIDEO` running mode) with WebGL GPU acceleration and automatic CPU fallback.
- **Model Asset**: Official Google MediaPipe `pose_landmarker_lite.task` (float16 quantized, ~5.5MB) loaded directly into browser memory.
- **Landmark Topology**: 33 full-body 3D anatomical landmarks (shoulders, elbows, wrists, hips, knees, ankles, ears, nose, and heel/toe reference vertices).
- **Canvas Rendering**: HTML5 Canvas overlay dynamically rendering skeletal connections, joint nodes, and positioning guide brackets.

### 2. Guided Capture Flow
1. **Instruction & Privacy Consent Screen**: Explains fitted clothing requirements, full-body framing, and explicit data protection commitment.
2. **Calibration Height Confirmation**: Uses user's existing verified height or requests manual height input (100–250 cm).
3. **Step 1: Front Silhouette**:
   - Real-time posture checks: Body visibility, shoulder leveling (&le; 10&deg; tilt), hip leveling (&le; 12&deg; tilt), and vertical framing (10%–92% viewport height).
   - Dynamic feedback pill indicating stance readiness.
   - 3-second visual countdown upon holding a steady pose.
4. **Step 2: Side Silhouette**:
   - 90&deg; side-turn detection with lateral shoulder-to-hip alignment checks.
   - Independent retake options for either front or side view.
   - Option to skip side capture and proceed with 2D front-only estimates.
5. **Session Processing & Memory Cleanup**: All media streams, video tracks, and WASM memory instances are cleanly released when navigating away.

### 3. Calibration & Dimensional Estimation Methodology
- **Monocular Calibration**:
  $$\text{Scale (cm/pixel)} = \frac{\text{Confirmed Height (cm)}}{\text{Anatomical Pixel Span (Ankles to Crown)}}$$
- **Perspective Limitations**: Monocular 2D smartphone cameras cannot reliably measure physical depth, muscle curvature, or tissue density without stereoscopic depth sensors.
- **Supported Linear Dimensions**:
  - `Height`: Corroborated with pixel span.
  - `Shoulder Width`: Bi-acromial distance between landmarks 11 and 12 with slight curvature offset.
  - `Sleeve Length`: Two-segment kinematic chain (shoulder &rarr; elbow &rarr; wrist).
  - `Inseam Length`: Crotch vertex to lateral malleolus (ankle).
  - `Outseam Length`: Iliac crest to lateral malleolus.
- **Circumference Measurements (Chest, Waist, Hips, Neck, Thigh, Arm)**:
  - When front and side profiles are captured, orthogonal diameters are fitted to an elliptical cross-section using Ramanujan's approximation:
    $$C \approx \pi \left[ 3(a + b) - \sqrt{(3a + b)(a + 3b)} \right]$$
  - Categorized as **`MODERATE CONFIDENCE`** or **`MANUAL MEASUREMENT REQUIRED`** with full uncertainty disclosures.
  - Uncaptured views or low-quality poses are strictly marked as requiring a physical tailor's tape measure. FITLY **never** fabricates fake AI measurements.

### 4. Confidence Scoring Engine
Each dimension is categorized with transparent confidence indicators:
- **`HIGH CONFIDENCE`**: Linear skeletal spans with full landmark visibility score &gt; 80% and leveled posture.
- **`MODERATE CONFIDENCE`**: Projected circumferential ellipses derived from both front and side captures with quality score &gt; 65%.
- **`LOW CONFIDENCE`**: Single-view linear approximations or postures with partial tilt/occlusion.
- **`MANUAL MEASUREMENT REQUIRED`**: Circumferences without side views, or dimensions with insufficient landmark certainty (e.g. neck, upper arm, weight).

### 5. Review & Confirmation Interface (`/dashboard/body-profile/scanner/review`)
- Displays side-by-side comparison between **AI Estimate**, **Saved Profile Value**, and **Manual Override**.
- Core dimensions prominently tagged.
- Unit toggle (`cm` &harr; `in`) converting values on the fly.
- Mandatory user approval: No existing verified measurements are overwritten without explicit user action.

### 6. Image Privacy & Biometric Security
- **100% In-Browser Execution**: Camera streams are processed frame-by-frame via client-side WebAssembly.
- **Zero Cloud Image Storage**: Photographs are **never** uploaded to Supabase, external servers, or third-party APIs.
- **No Analytics Logging of Media**: Zero photographic frames are sent to monitoring tools.
- **Immediate Cleanup**: Video tracks and WebAssembly memory instances are closed immediately when leaving the scanner.

### 7. Database Migration
The Stage 4 migration is located at:
`supabase/migrations/20261102000002_add_scanner_metadata.sql`
- Adds `measurement_metadata JSONB` (stores calibration score, scan date, quality metrics).
- Adds `scanner_version TEXT` (e.g. `'fitly-cv-1.0'`).
- Adds `last_scan_at TIMESTAMPTZ`.
- Updates `handle_measurement_update` trigger to log scanner provenance in `body_measurement_history`.

---

## ⚙️ Supabase Setup & Execution Instructions

### 1. Create a Supabase Project
1. Visit [supabase.com](https://supabase.com) and create a new project.
2. Under **Project Settings -> API**, copy your **Project URL** and **anon / public** key.

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Update `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Apply the Database Migrations
Choose one of the following methods:

**Method A: Supabase SQL Editor (Recommended)**
1. Open your Supabase Dashboard &rarr; **SQL Editor**.
2. Click **New Query**.
3. Run `supabase/migrations/20261102000000_create_profiles.sql` (Creates profiles and auth hooks).
4. Run `supabase/migrations/20261102000001_create_body_measurements.sql` (Creates `body_measurements`, `body_measurement_history`, RLS policies, and snapshot triggers).
5. Run `supabase/migrations/20261102000002_create_optical_scans.sql` (Creates optical scan vault and privacy policies).
6. Run `supabase/migrations/20261102000003_brand_sizing_intelligence.sql` (Creates brand sizing intelligence tables, admin RBAC, RLS policies, and initial seeds).
7. Verify in **Table Editor** that `brands`, `clothing_categories`, `products`, `garment_sizes`, `garment_measurements`, `sizing_data_sources`, and `user_roles` exist with RLS enabled.

**Method B: Supabase CLI**
```bash
npx supabase db push
# or
npx supabase migration up
```

### 4. Configure Supabase Authentication Redirects & Emails
1. In your Supabase Dashboard &rarr; **Authentication -> URL Configuration**:
   - **Site URL**: `http://localhost:3000`
   - **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/onboarding`
     - `http://localhost:3000/reset-password`
     - `http://localhost:3000/dashboard`
2. In **Authentication -> Providers -> Email**:
   - Ensure **Enable Email Signup** is enabled.
   - For real production email verification, keep **Confirm email** turned ON.
   - (For local developer speed without checking email inboxes, you can optionally toggle Confirm email off).

---

## 🏷️ Stage 5: Brand Sizing Intelligence Database

FITLY's Stage 5 establishes the core database and administrative governance system that powers the universal clothing size recommendation engine.

### 1. Database Architecture & Schema
The database migration is located at:
`supabase/migrations/20261102000003_brand_sizing_intelligence.sql`

- **`brands`**: Verified fashion brands directory (`id`, `name`, `slug`, `website_url`, `logo_url`, `country_of_origin`, `description`, `is_active`, `created_at`, `updated_at`).
- **`clothing_categories`**: Expandable garment classification tree (`id`, `name`, `slug`, `parent_category_id`, `description`, `created_at`) pre-seeded with 12 foundational categories.
- **`products`**: Apparel styles with fabric specs, fit silhouettes, stretch dynamics, and verification status (`id`, `brand_id`, `category_id`, `product_name`, `product_slug`, `product_url`, `product_image_url`, `product_code`, `gender_category`, `fit_type`, `fabric_composition`, `stretch_level`, `product_description`, `data_source`, `verification_status`, `is_active`, timestamps).
- **`garment_sizes`**: Granular sizing scales per garment (`id`, `product_id`, `size_label`, `size_system`, `sort_order`, `is_available`, `created_at`).
- **`garment_measurements`**: Canonical physical garment specifications in centimeters (`id`, `garment_size_id`, `chest_cm`, `waist_cm`, `hip_cm`, `shoulder_width_cm`, `garment_length_cm`, `sleeve_length_cm`, `inseam_cm`, `thigh_cm`, `rise_cm`, `neck_cm`, `measurement_type`, `measurement_notes`, timestamps).
- **`sizing_data_sources`**: Provenance registry documenting data collection origins (`id`, `product_id`, `source_name`, `source_url`, `source_type`, `verification_status`, `collected_at`, `last_verified_at`, `notes`, `created_at`).
- **`user_roles`**: Cryptographic server-side role-based authorization (`id`, `user_id`, `role`, `created_at`) with `is_admin()` Security Definer function.

### 2. Measurement Dimension Separation (Circumference vs Flat Width)
FITLY enforces strict categorical separation of measurement types to prevent recommendation distortions:
- `garment_circumference`: Full 360-degree perimeter of the garment.
- `garment_flat_width`: Half-width measurement taken seam-to-seam on a flat surface.
- `body_measurements`: Human anatomical body dimensions corresponding to the garment.
- `recommended_body_measurements`: Official brand-recommended customer body target ranges.

### 3. Data Provenance & Verification Lifecycle
- **`verified`**: Confirmed against official brand technical specs or physical measuring tape audit. Eligible for production size recommendations.
- **`pending_review`**: Staged for specialist inspection in administrative queue.
- **`unverified`**: Imported catalog data with provisional status; excluded from algorithmic recommendations.
- **`rejected`**: Discredited or unreliable sizing data flagged for audit.

### 4. Application Routes
- Public:
  - `/brands`: Searchable brand directory with coverage stats and category tags.
  - `/brands/[slug]`: Brand profile showing verified product sizing specifications, measurement matrices, and fit details.
- Protected Admin:
  - `/admin`: Sizing intelligence governance overview and metric counters.
  - `/admin/brands`: Brand directory management.
  - `/admin/categories`: Category schema & dimensional requirements viewer.
  - `/admin/products`: Product catalog with status toggles and filtering.
  - `/admin/products/new`: Multi-size measurement matrix entry form and batch CSV/JSON parser.
  - `/admin/products/[id]`: Product audit page with measurement inspections and verification notes.
  - `/admin/data-sources`: Data provenance audit log.

---

## 🧪 Authentication Testing Matrix

| Scenario | Test Procedure | Expected Result |
|---|---|---|
| **1. New user registration** | Submit valid name, email, and strong password on `/signup` | Verification screen appears with user email and resend button |
| **2. Duplicate email** | Register with an email that is already registered | Meaningful error: "An account with this email already exists" |
| **3. Invalid email** | Enter `invalid-email` on signup or login | Error: "Please enter a valid email address" |
| **4. Weak password** | Enter `<8 chars` or missing number/symbol | Live password requirements checklist shows missing criteria |
| **5. Password mismatch** | Enter mismatched passwords | Error: "Passwords do not match" |
| **6. Email verification** | Click confirmation link in verification email | Routes to `/auth/callback` &rarr; exchanges session &rarr; `/onboarding` |
| **7. Login with valid credentials** | Sign in on `/login` | Redirects to `/dashboard` (or `/onboarding` if incomplete) |
| **8. Login with incorrect credentials** | Enter wrong password on `/login` | Error: "Incorrect email or password. Please verify..." |
| **9. Forgot password** | Enter email on `/forgot-password` | Success message and recovery email sent with 60s cooldown |
| **10. Password reset** | Follow recovery link & submit new password on `/reset-password` | Updates password in Supabase and directs to dashboard |
| **11. Session persistence** | Refresh `/dashboard` in browser | Session maintained seamlessly via SSR cookies |
| **12. Protected dashboard access** | Open `/dashboard` in private window without session | Redirected to `/login?redirect_to=%2Fdashboard` |
| **13. Logout** | Click "Sign Out" in dashboard or settings | Clears session cookies and redirects to `/login` |
| **14. Incomplete onboarding resume** | Log out during onboarding step 3, log back in | Automatically routed back to `/onboarding` with saved data |
| **15. Profile updates** | Modify country, shopping categories, or drape in `/dashboard/settings` | Updates saved to Supabase with instant confirmation toast |
| **16. Access to another user's profile** | Direct API query for foreign user's UUID | Blocked by Supabase Row Level Security (RLS) |

---

## 💻 Local Development

```bash
# Install dependencies
npm install

# Start development server with Turbopack
npm run dev

# Run ESLint verification
npm run lint

# Build production bundle
npm run build

# Start production server
npm start
```
