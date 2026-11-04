# FITLY — Pilot Shopper & Customer Journey Guide

**Document Version:** 1.0.0  
**Stage:** Stage 12 (Controlled Enterprise Pilot Launch)  
**Audience:** Pilot Consumers, Fashion Shoppers, User Support Personnel  
**Platform Slogan:** *One body. Every brand. The right fit.*

---

## 1. What is FITLY?

FITLY eliminates clothing size guesswork across fashion brands. Instead of relying on confusing, contradictory size charts, FITLY allows you to save your body measurements **once** in a private, encrypted vault.

When you view clothing from supported brands, FITLY calculates the right size based on the physical garment's verified measurements, fabric stretch, and your personal fit preference (Slim, Regular, Relaxed, or Oversized).

---

## 2. The 7-Step Pilot Customer Journey

```mermaid
graph TD
    Step1["1. Create Account"] --> Step2["2. Enter Body Measurements (Manual - Primary)"]
    Step2 --> Step3["3. Review & Save Vault"]
    Step3 --> Step4["4. Find My Size (Paste URL)"]
    Step4 --> Step5["5. Sizing Recommendation & Score"]
    Step5 --> Step6["6. Confirmed Delivery"]
    Step6 --> Step7["7. Provide Fit Feedback"]
```

### Step 1: Create Your Private Account
1. Visit the pilot URL: `https://pilot.fitly.fashion/signup`.
2. Enter your email and choose a strong password (minimum 8 characters with upper, lower, number, and symbol).
3. Select your preferred measurement unit: **Centimeters (cm)** or **Inches (in)**.

### Step 2: Enter Body Measurements (The Primary Flow)
> **IMPORTANT:** Manual measurement entry with a standard tailor's tape is FITLY's **primary, most accurate customer journey**.
1. Navigate to **Body Silhouette** (`/dashboard/body-profile/edit`).
2. Follow the illustrated measurement guides:
   - **Height:** Stand straight against a flat wall without shoes.
   - **Chest:** Measure around the fullest part of your chest, keeping the tape level under your arms.
   - **Waist:** Measure around your natural waistline (narrowest part of your torso).
   - **Hips:** Measure around the fullest part of your hips and seat.
   - **Shoulder Width:** Measure straight across the back from shoulder bone to shoulder bone.
   - **Inseam:** Measure from the crotch seam to the bottom of your ankle.

#### What About the AI Camera Scanner?
- The AI body scanner (`/dashboard/body-profile/scanner`) is **strictly optional**.
- It is designed solely as a supplementary convenience for shoppers who do not currently own a tailor's tape measure.
- **Privacy Guarantee:** Camera frames are processed 100% inside your browser using WebAssembly. Zero photos or videos are ever uploaded or saved on any server.
- The scanner will **never** overwrite your manually entered measurements without your explicit approval.

### Step 3: Review & Save Your Silhouette
1. Review your measurements on the silhouette review screen.
2. Click **Save to Vault**.
3. Your measurements are encrypted and saved to your private profile.
4. **Zero-Sharing Rule:** Your body measurements are **never** shared with fashion brands, advertisers, or third parties. Brands only receive anonymized aggregate returns data.

### Step 4: Find My Size via Product URL
1. Browse clothing on any supported pilot retailer website (e.g. Zara, Uniqlo, Levi's, H&M, or our pilot partner stores).
2. Copy the product URL from your browser address bar.
3. Open **Find My Size** in FITLY (`/find-my-size`).
4. Paste the URL and click **Analyze Product**.

### Step 5: Sizing Recommendation & Confidence Breakdown
FITLY computes the mathematical ease allowances across all available sizes and presents:
- **Recommended Size:** e.g., Size **M** (with compatibility score, e.g. **94%**).
- **Alternative Size:** The next closest match (e.g., Size **L** if you prefer a looser drape).
- **Confidence Explanation:**
  - **High Confidence:** All physical garment specifications are verified by technical apparel staff.
  - **Moderate Confidence:** Core dimensions are verified; minor styling ease is estimated.
  - **Low / No Recommendation:** The brand has not yet provided verified measurements. FITLY will honestly disclose when data is incomplete rather than giving you a false guess!

### Step 6: Confirmed Purchase & Delivery
1. Purchase your recommended size from the retailer store.
2. When your order is delivered, you will receive a notification in your FITLY dashboard to confirm your fit experience.

### Step 7: Provide Post-Delivery Fit Feedback
1. Navigate to **Fit Feedback** (`/dashboard/fit-feedback`).
2. Rate the overall fit (Perfect, Slightly tight, Too tight, Slightly loose, Too loose).
3. If specific areas felt tight or loose (e.g. shoulders or waist), tag the affected dimension.
4. **How Feedback Helps You:** FITLY's Personalization Engine learns your subtle anatomical preferences over time, automatically calibrating future recommendations for you without changing your canonical body measurements!

---

## 3. Your Privacy Rights & Data Control

- **Data Export (GDPR Art. 20):** Download your complete profile, measurements, sizing history, and feedback archive at any time from **Dashboard > Settings > Privacy & Data Rights**.
- **Permanent Account Deletion (GDPR Art. 17):** Type `"DELETE MY DATA"` in Settings to permanently purge your profile, measurements, history, and personalization records. Preserved feedback is completely de-identified (`user_id = NULL`) so you can never be re-identified.

