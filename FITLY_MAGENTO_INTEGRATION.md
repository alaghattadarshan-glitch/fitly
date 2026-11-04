# FITLY Adobe Commerce / Magento 2 Integration Guide

## 1. Introduction

This guide describes how to connect Adobe Commerce and Magento 2 stores to FITLY's universal clothing size intelligence platform.

---

## 2. Configuration & Authentication

### 2.1 Generating Integration Tokens in Magento
1. In the Magento Admin Panel, navigate to **System > Extensions > Integrations**.
2. Click **Add New Integration**.
3. Under **Integration Info**, set Name: `FITLY Sizing Intelligence`.
4. Under **API Resource Access**, grant access to:
   - `Catalog > Inventory > Products` (Read)
   - `Sales > Operations > Orders` (Read)
   - `Sales > Operations > Shipments` (Read)
   - `Sales > Operations > Credit Memos` (Read)
5. Save and click **Activate**.
6. Note down the generated **Access Token**.

### 2.2 Adding Credentials to FITLY Brand Portal
In FITLY Brand Portal (`/brand-portal/integrations/magento`):
- Set **Magento REST API Base URL**: `https://shop.yourbrand.com/rest/V1`
- Set **Access Token (Bearer)**: Paste the token generated above.
- Set **Webhook Signing Secret**: Enter a shared secret for HMAC verification.

---

## 3. Configurable Products & Attribute Mapping

Magento stores apparel sizing as configurable parent products linked to simple child variants via size attributes.

### FITLY Normalization Rules
1. **Configurable Product Links**: FITLY parses `extension_attributes.configurable_product_links` and maps each child entity to a discrete size option.
2. **Size Attribute Parsing**: If `custom_attributes` contains `size` or clothing attributes, FITLY normalizes the numerical or textual value (e.g. `32`, `M`, `Large`) to the canonical label.
3. **Parent Line Item Exclusion**: When orders contain both parent configurable lines and physical child lines, FITLY processes only the physical simple child line items to prevent double-counting.

---

## 4. Webhook / Observer Delivery

Configure Magento events or plugins to dispatch HTTP POST notifications to:
```
https://your-domain.fitly.app/api/webhooks/magento
```

### Headers Required
```http
Content-Type: application/json
Authorization: Bearer <your_magento_secret_token>
X-Magento-Event: sales_order_place_after | sales_order_creditmemo_save_after
```

---

## 5. Security & Privacy Guarantees
- Endpoints enforce timing-safe Bearer and HMAC signature validations.
- Event deduplication prevents double-counting returns or purchases in Stage 9 analytics.
- Zero customer body measurement data is shared with the Magento database or storefront.

