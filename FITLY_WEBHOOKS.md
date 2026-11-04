# FITLY Webhooks & Event Ingestion Specification

## 1. Overview

FITLY provides real-time webhook ingestion endpoints for ecommerce platforms (Shopify, Adobe Commerce/Magento, and custom partners) to synchronize purchase, delivery, return, and catalog events.

All webhook endpoints enforce:
1. **Cryptographic HMAC Signature Verification** (`timingSafeEqual`).
2. **Replay Attack Defense** ($\pm 5$ minute timestamp validity window).
3. **Strict Idempotency** (deduplication on `(provider, external_event_id)` and `idempotency_key`).
4. **Exponential Backoff & Dead-Letter Queuing** (up to 5 retries before isolation).

---

## 2. Ingestion Endpoints

| Provider | Endpoint | Method | Signature Header |
|---|---|---|---|
| **Shopify** | `/api/webhooks/shopify` | `POST` | `X-Shopify-Hmac-Sha256` |
| **Adobe Commerce / Magento** | `/api/webhooks/magento` | `POST` | `Authorization: Bearer <token>` or `X-Magento-Signature` |
| **Generic Partner** | `/api/webhooks/partner/:provider` | `POST` | `X-Signature` & `X-Timestamp` |

---

## 3. Shopify Webhook Verification

Shopify signs payloads using the shared app webhook secret. The signature is sent in the `X-Shopify-Hmac-Sha256` header as a Base64-encoded HMAC-SHA256 digest of the raw request body.

### Verification Implementation
```typescript
import crypto from "crypto";

function verifyShopifyWebhook(rawBody: string, signature: string, secret: string): boolean {
  const hmac = crypto.createHmac("sha256", secret).update(rawBody).digest("base64");
  const bufA = Buffer.from(signature.trim(), "utf-8");
  const bufB = Buffer.from(hmac, "utf-8");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}
```

### Supported Shopify Topics
- `orders/create`: Records purchase event for denominator tracking.
- `orders/fulfilled`: Records fulfillment date for delivery outcome tracking.
- `refunds/create`: Ingests returns and maps return notes to the FITLY fit discrepancies taxonomy.
- `products/create` & `products/update`: Synchronizes incoming products with `verification_status: "unverified"`.

---

## 4. Magento / Adobe Commerce Webhook Verification

Magento REST webhooks authenticate using either:
1. `Authorization: Bearer <shared_integration_token>`
2. `X-Magento-Signature: sha256=<hex_digest>`

### Supported Events
- `sales_order_place_after`: Order placed. Configurable product parent items are automatically filtered to avoid duplicate counts.
- `sales_order_shipment_save_after`: Order fulfillment event.
- `sales_order_creditmemo_save_after`: Credit memo / refund event.

---

## 5. Generic Partner Webhooks

Custom storefronts can stream events to `/api/webhooks/partner/:provider`.

### Required Headers
```http
POST /api/webhooks/partner/custom_store
Content-Type: application/json
X-Signature: hex_or_base64_hmac_sha256
X-Timestamp: 2026-11-04T00:30:00Z
X-Event-Type: purchase | return | exchange
```

### Signature Calculation
```bash
HMAC-SHA256(raw_body, shared_secret) -> Hex
```

---

## 6. Anti-Replay & Idempotency Guarantee

### Timestamp Replay Protection
Webhooks must include a timestamp header (`X-Timestamp` or `X-Shopify-Triggered-At`). FITLY validates that the timestamp is within $\pm 300$ seconds (5 minutes) of current server time:
$$\Delta t = |t_{\text{server}} - t_{\text{request}}| \le 300\text{ seconds}$$
Requests with older timestamps are rejected with HTTP 401.

### Idempotency Key Formulation
If an `idempotency-key` header is not provided, FITLY computes a deterministic key:
```
key = `${provider}:${brandAccountId}:${eventType}:${externalEventId}`
```
If an event with the same key has already been processed:
- Return HTTP 200 with `{ received: true, isDuplicate: true, eventId: "..." }`.
- Downstream metrics and database records are **not** duplicated.

---

## 7. Retry Policies & Dead-Letter Queue

If downstream processing fails:
1. **Attempt 1**: 60-second backoff.
2. **Attempt 2**: 120-second backoff.
3. **Attempt 3**: 240-second backoff.
4. **Attempt 4**: 480-second backoff.
5. **Attempt 5**: 960-second backoff.
6. **Attempt > 5**: Marked `dead_lettered = true` and quarantined in `integration_event_failures`.

Administrators can inspect and trigger manual retries in the FITLY Admin Console at `/admin/integrations/failures`.

