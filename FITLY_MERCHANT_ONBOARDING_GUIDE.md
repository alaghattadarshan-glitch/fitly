# FITLY — Pilot Merchant Onboarding & Technical Integration Guide

**Document Version:** 1.0.0  
**Stage:** Stage 12 (Controlled Enterprise Pilot Launch)  
**Audience:** Fashion Brand Directors, Technical Apparel Specialists, Ecommerce Engineers  
**Platform Slogan:** *One body. Every brand. The right fit.*

---

## 1. Introduction for Fashion Brand Partners

Welcome to the FITLY Enterprise Pilot. FITLY is an algorithmic fashion sizing intelligence platform designed to eliminate clothing size guesswork and cut sizing-related returns.

Unlike static size charts that force shoppers to guess between conflicting sizing standards, FITLY matches customers' private anatomical measurements directly against your verified physical garment dimensional specifications (ease allowances, fabric stretch, and cut styles).

---

## 2. Onboarding Workflow (Step-by-Step)

The merchant onboarding process is completed through the Brand Portal at `/brand-portal/onboarding` across 7 guided steps:

```mermaid
graph LR
    Step1["1. Brand Profile"] --> Step2["2. Store Connection"]
    Step2 --> Step3["3. API Credentials"]
    Step3 --> Step4["4. Catalog Ingestion"]
    Step4 --> Step5["5. Sizing Quality Review"]
    Step5 --> Step6["6. Sizing Sandbox"]
    Step6 --> Step7["7. Support & Launch"]
```

### Step 1: Merchant Account & Brand Profile
1. Log in to your Brand Intelligence Portal account (`/login?redirect_to=/brand-portal`).
2. Verify your brand name, official ecommerce domain, and primary sizing unit preference (`cm` or `inches`).
3. Designate technical apparel team members who will have authority to review and verify garment specifications.

### Step 2: Store Connection

#### Option A: Shopify One-Click OAuth
1. Select **Shopify** in the Store Connection panel.
2. Enter your store domain (e.g. `your-brand.myshopify.com`).
3. Click **Authorize Store**.
4. You will be redirected to Shopify Admin to approve the FITLY Sizing Intelligence app.
5. Upon authorization, the following webhooks are automatically registered:
   - `orders/create`: Captures line-item purchases with recommended size tags.
   - `orders/fulfilled`: Records garment delivery to trigger feedback prompts.
   - `refunds/create`: Ingests return events and categorizes sizing mismatch reasons.
   - `app/uninstalled`: Disconnects integration and revokes tokens.

#### Option B: Adobe Commerce (Magento 2) REST Integration
1. In Magento Admin, navigate to **System > Extensions > Integrations**.
2. Create an integration named `FITLY Platform` with Catalog and Sales permissions.
3. Enter your Magento Base URL and issued Access Token in **Brand Portal > Integrations > Magento**.

#### Option C: Direct Partner API
1. Select **Direct Partner API** if using a headless ecommerce architecture (Commerce Layer, BigCommerce, Commercelayer, custom backend).

### Step 3: Partner API Key Generation
1. In the API Credentials step, click **Generate New Partner API Key**.
2. Select requested scopes:
   - `recommendations:read`: Sizing queries for shoppers.
   - `catalog:read` / `catalog:write`: Catalog sync.
   - `events:write`: Purchase, fulfillment, and return ingestion.
3. **Important:** Copy the issued secret immediately (`fitly_live_...`). In accordance with security standards, the raw secret is never stored in plaintext and cannot be retrieved again.

### Step 4: Catalog Ingestion & Sizing Sync
1. Click **Initialize Catalog Sync** to pull your product titles, SKUs, and size variants.
2. **Data Hygiene Rule:** All newly imported products are automatically flagged with `verification_status: 'unverified'`.
3. FITLY's sizing engine will **never** generate high-confidence recommendations for products until verified garment specifications are added.

### Step 5: Garment Measurement Verification
1. Open the Garment Quality Review table.
2. For each garment, review the required dimensions:
   - **Tops (T-shirts, Shirts, Hoodies):** Chest circumference, garment length, shoulder width.
   - **Bottoms (Trousers, Jeans, Shorts):** Waist circumference, hips circumference, inseam length.
3. Once dimensional specifications are confirmed, change status from `unverified` to `verified`.

### Step 6: Live Recommendation Sandbox Testing
1. Use the built-in recommendation sandbox to simulate customer queries before launching live.
2. Input sample customer body measurements (e.g., Height: 180cm, Chest: 102cm, Waist: 86cm).
3. Select customer fit preference (Slim, Regular, Relaxed, Oversized).
4. Click **Simulate Sizing Query** to inspect FITLY's recommended size, compatibility score, and transparent confidence assessment.

### Step 7: Pilot Launch & Technical Support
1. Review the connection checklist to verify active webhooks and tenant isolation.
2. Access your live pilot metrics dashboard at `/brand-portal/pilot-metrics`.
3. Contact your dedicated pilot account manager at `enterprise-pilot@fitly.fashion` or via your private Slack channel `#pilot-[brand]`.

