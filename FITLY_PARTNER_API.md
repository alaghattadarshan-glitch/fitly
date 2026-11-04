# FITLY Partner REST API (v1) Specification

## 1. Overview & Architectural Principles

The FITLY Partner REST API (`/api/v1/`) allows authorized fashion ecommerce retailers and headless storefronts to integrate FITLY sizing intelligence directly into their shopping journeys.

### Core Guarantees
- **Customer Consent Gated**: Sizing intelligence queries strictly require a `customerConsentToken`. Recommendations cannot be queried without explicit customer opt-in.
- **Zero Raw Measurement Disclosure**: The partner API **never returns raw customer body measurements** (chest, waist, hips, height). Retailers only receive the recommended size label, confidence level, compatibility score, and fit explanation.
- **Unverified Catalog Isolation**: Products synchronized via the partner API are ingested with `verification_status: "unverified"`. They are never automatically used as verified garment specifications without human quality review.
- **Cryptographic Authentication**: API keys use SHA-256 hash storage with prefix indexing. Raw secret tokens are displayed once upon creation and cannot be retrieved later.

---

## 2. Authentication & Scopes

All requests to `/api/v1/` must include a partner API key in the `Authorization` header:

```http
Authorization: Bearer fitly_live_8f3a9b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a
```
Alternatively, pass `X-Api-Key: fitly_live_...`.

### Key Environments
- `fitly_live_...`: Production environment.
- `fitly_test_...`: Staging and continuous integration.
- `fitly_sandbox_...`: Sandbox development environment.

### Permission Scopes
| Scope | Description |
|---|---|
| `recommend:read` | Query consent-gated size recommendations for verified products. |
| `catalog:read` | Read products and sizing records from the brand's catalog. |
| `catalog:write` | Ingest external product draft records into the brand catalog. |
| `events:write` | Ingest purchase, fulfillment, return, and exchange webhook events. |
| `analytics:read` | Access aggregate fit satisfaction and returns reduction KPIs. |

---

## 3. Endpoints

### 3.1 POST `/api/v1/fit/recommend`
Generates a personalized size recommendation for an authorized customer and verified garment.

**Required Scope**: `recommend:read`

#### Request Headers
```http
Content-Type: application/json
Authorization: Bearer fitly_live_...
```

#### Request Body
```json
{
  "customerConsentToken": "cct_user_8f3a9e2d1c",
  "productId": "prod-zara-oxford-01",
  "fitPreference": "regular",
  "externalCustomerId": "cust_12345"
}
```

#### Response (200 OK)
```json
{
  "status": "recommended",
  "productId": "prod-zara-oxford-01",
  "recommendedSize": "M",
  "alternativeSize": "L",
  "confidenceLevel": "high",
  "compatibilityScore": 94,
  "fitExplanation": "Size M provides the optimal fit profile for regular styling based on verified garment specifications.",
  "personalizedAdjustmentsApplied": false,
  "dataLimitationsNotice": "Recommendations reflect verified garment measurements and anatomical ease models."
}
```

---

### 3.2 GET `/api/v1/products`
Retrieves a paginated catalog of brand products.

**Required Scope**: `catalog:read`

#### Query Parameters
- `page` (integer, default `1`): Page number.
- `limit` (integer, default `20`, max `100`): Results per page.
- `category` (string, optional): Filter by clothing category UUID.

#### Response (200 OK)
```json
{
  "data": [
    {
      "id": "prod-zara-oxford-01",
      "name": "Classic Oxford Cotton Shirt",
      "slug": "classic-oxford-cotton-shirt",
      "product_code": "ZAR-OX-001",
      "verification_status": "verified",
      "sizes": ["S", "M", "L", "XL"]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

---

### 3.3 GET `/api/v1/products/:id`
Retrieves a single product with verified size specifications.

**Required Scope**: `catalog:read`

#### Response (200 OK)
```json
{
  "data": {
    "id": "prod-zara-oxford-01",
    "name": "Classic Oxford Cotton Shirt",
    "slug": "classic-oxford-cotton-shirt",
    "product_code": "ZAR-OX-001",
    "verification_status": "verified",
    "sizes": [
      { "size_label": "S", "chest_cm": 104, "shoulder_width_cm": 45 },
      { "size_label": "M", "chest_cm": 110, "shoulder_width_cm": 47 },
      { "size_label": "L", "chest_cm": 116, "shoulder_width_cm": 49 }
    ]
  }
}
```

---

### 3.4 POST `/api/v1/products/sync`
Ingests draft or unverified products from retailer catalogs.

**Required Scope**: `catalog:write`

#### Request Body
```json
{
  "products": [
    {
      "externalProductId": "10042",
      "title": "Relaxed Heavyweight Hoodie",
      "vendor": "Zara",
      "variants": [
        { "externalVariantId": "v1", "sizeLabel": "M", "sku": "ZAR-HD-M" }
      ]
    }
  ]
}
```

#### Response (201 Created)
```json
{
  "success": true,
  "recordsProcessed": 1,
  "verificationStatus": "unverified",
  "message": "1 product(s) ingested into brand catalog as unverified. Garment specifications require physical verification before inclusion in high-confidence recommendations."
}
```

---

### 3.5 POST `/api/v1/events/purchase`
Records a customer purchase event to maintain the confirmed-purchase denominator in returns analytics.

**Required Scope**: `events:write`

#### Request Body
```json
{
  "orderId": "ord_884920",
  "total": 129.50,
  "currency": "EUR",
  "items": [
    {
      "productId": "prod-zara-oxford-01",
      "sizeLabel": "M",
      "quantity": 1,
      "price": 49.90
    }
  ]
}
```

#### Response (201 Created)
```json
{
  "success": true,
  "eventId": "f7a3b1c2-d4e5-4f6a-8b9c-0d1e2f3a4b5c",
  "isDuplicate": false,
  "status": "processed",
  "message": "Purchase event processed successfully."
}
```

---

### 3.6 POST `/api/v1/events/return` & POST `/api/v1/events/exchange`
Records a customer return or exchange event for fit analysis.

**Required Scope**: `events:write`

#### Request Body
```json
{
  "returnId": "ret_991823",
  "orderId": "ord_884920",
  "reason": "Item Too Small / Tight",
  "items": [
    {
      "productId": "prod-zara-oxford-01",
      "sizeLabel": "M",
      "quantity": 1
    }
  ]
}
```

---

## 4. Error Responses

All errors return JSON with HTTP 4xx or 5xx status:

```json
{
  "error": "Customer consent token is required. Sizing intelligence cannot be queried without explicit customer authorization.",
  "code": "CONSENT_TOKEN_REQUIRED"
}
```

| HTTP Status | Error Code | Description |
|---|---|---|
| `401` | `AUTH_MISSING_API_KEY` | Missing or malformed Authorization header. |
| `401` | `AUTH_INVALID_KEY` | API key is invalid, revoked, or expired. |
| `403` | `AUTH_INSUFFICIENT_SCOPE` | Key lacks the required permission scope. |
| `400` | `CONSENT_TOKEN_REQUIRED` | Missing mandatory customer consent token. |
| `404` | `PRODUCT_NOT_FOUND` | Product ID does not exist in catalog. |
| `429` | `RATE_LIMIT_EXCEEDED` | Request rate exceeded allowed RPM for key. |

