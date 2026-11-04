# FITLY Shopify & Shopify Plus Integration Guide

## 1. Introduction

This guide describes how to connect Shopify and Shopify Plus storefronts to FITLY's universal clothing size intelligence engine.

---

## 2. Integration Modes

FITLY supports two integration modes for Shopify retailers:

1. **Custom Private App / Storefront Integration** (Headless or Liquid storefront using Partner API).
2. **Shopify Webhooks & Admin REST API** (Automated event streaming for purchases, fulfillment, and refunds).

---

## 3. Webhook Setup in Shopify Admin

1. In Shopify Admin, navigate to **Settings > Notifications > Webhooks**.
2. Click **Create webhook**.
3. Configure the following webhooks:

### Event: Order Creation
- **Event**: `Order creation` (`orders/create`)
- **Format**: `JSON`
- **URL**: `https://your-domain.fitly.app/api/webhooks/shopify`
- **Webhook API version**: `Latest (2026-01)`

### Event: Order Fulfillment
- **Event**: `Order fulfillment` (`orders/fulfilled`)
- **Format**: `JSON`
- **URL**: `https://your-domain.fitly.app/api/webhooks/shopify`
- **Webhook API version**: `Latest (2026-01)`

### Event: Refund Creation
- **Event**: `Refund creation` (`refunds/create`)
- **Format**: `JSON`
- **URL**: `https://your-domain.fitly.app/api/webhooks/shopify`
- **Webhook API version**: `Latest (2026-01)`

---

## 4. Webhook Signing Secret Configuration

Find your webhook signing secret at the bottom of the Shopify Notifications settings page:
```
Your webhooks will be signed with: shp_whsec_...
```

Add this secret to your environment variables or in FITLY Brand Portal (`/brand-portal/integrations/shopify`):
```env
SHOPIFY_WEBHOOK_SECRET="shp_whsec_your_shopify_secret_here"
```

---

## 5. Front-End Storefront Embed

Embed the FITLY "Find My Size" recommendation widget on product pages using the Partner API:

```javascript
// Step 1: Customer authorizes sizing recommendation
const consentToken = await getCustomerConsentToken();

// Step 2: Query FITLY size recommendation
const response = await fetch("https://fitly.app/api/v1/fit/recommend", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer fitly_live_your_partner_api_key",
  },
  body: JSON.stringify({
    customerConsentToken: consentToken,
    productId: "{{ product.id }}",
    fitPreference: "regular",
  }),
});

const result = await response.json();
if (result.status === "recommended") {
  document.getElementById("fitly-recommended-size").innerText = result.recommendedSize;
  document.getElementById("fitly-fit-explanation").innerText = result.fitExplanation;
}
```

---

## 6. Security Guarantees
- Raw body measurements (chest, waist, hips) are **never** returned to the storefront JavaScript.
- Customer accounts remain strictly separated and isolated by Row Level Security (RLS).
- HMAC validation ensures that only genuine Shopify events are processed into returns analytics.

