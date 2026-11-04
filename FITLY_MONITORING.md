# FITLY — Production Monitoring, Observability & Alerting Architecture

**Document Version:** 1.0.0  
**Stage:** Stage 11 (Enterprise Deployment, Security Hardening & Production Readiness)  
**Classification:** Site Reliability Engineering (SRE) & Observability Runbook

---

## 1. Observability Architecture Overview

FITLY employs a unified telemetry architecture spanning edge middleware, serverless API routes, background sync queues, and database health probes.

```mermaid
graph LR
    NextApp["Next.js Application"] --> Logger["Structured JSON Logger (src/lib/observability/logger.ts)"]
    Logger --> Scrubbing["Automatic PII & Biometric Scrubber"]
    Scrubbing --> LogSink["Datadog / Logflare / BetterStack / CloudWatch"]
    Probes["Health Probes (/api/health, /api/ready, /api/live)"] --> UptimeKuma["Uptime Monitoring / Synthetic Checkers"]
    Database["Supabase Database"] --> PgMetrics["pg_stat_activity / Connection Pool Telemetry"]
```

---

## 2. Health & Readiness Probes

FITLY exposes three standard RFC/Kubernetes-compatible probes for cluster orchestrators, edge load balancers, and synthetic uptime monitors:

### 2.1 `/api/health` — Full System Health Check
- **Purpose:** Verifies application runtime status, database connectivity, heap memory usage, uptime, and version.
- **Method:** `GET /api/health`
- **Response Format:**
  ```json
  {
    "status": "healthy",
    "timestamp": "2026-11-04T00:00:00.000Z",
    "uptimeSeconds": 1420.5,
    "version": "1.0.0",
    "checks": {
      "database": {
        "status": "connected",
        "latencyMs": 14.2
      },
      "memory": {
        "status": "healthy",
        "heapUsedMb": 58.4,
        "heapTotalMb": 92.1,
        "rssMb": 115.3
      }
    }
  }
  ```
- **HTTP Codes:** `200 OK` when healthy; `503 Service Unavailable` when database connectivity fails.

### 2.2 `/api/ready` — Traffic Ingestion Readiness Probe
- **Purpose:** Signals whether the instance is ready to receive traffic (used by Kubernetes / load balancer rollout controllers).
- **Method:** `GET /api/ready`
- **Response Format:** `{"ready": true, "timestamp": "..."}`
- **HTTP Code:** `200 OK`

### 2.3 `/api/live` — Process Liveness Probe
- **Purpose:** Fast lightweight check confirming the Node.js event loop is responsive.
- **Method:** `GET /api/live`
- **Response Format:** `{"alive": true, "timestamp": "..."}`
- **HTTP Code:** `200 OK`

---

## 3. Structured Logging & PII Scrubbing Engine

All application logging is channeled through `src/lib/observability/logger.ts` emitting single-line JSON log events for automated ingestion.

### 3.1 Log Format Example
```json
{
  "timestamp": "2026-11-04T00:15:30.125Z",
  "level": "info",
  "message": "Processed size recommendation calculation",
  "correlationId": "req_8f1b2c4e9d0a",
  "environment": "production",
  "context": {
    "brandId": "brand-zara",
    "productId": "prod-zara-tshirt",
    "recommendedSize": "M",
    "matchScore": 94
  }
}
```

### 3.2 Automated Biometric & Secret Scrubbing Rules
To comply with GDPR and biometric privacy standards, the logger automatically strips or redacts sensitive keys:
- **Authentication Secrets:** `password`, `token`, `secret`, `authorization`, `cookie`, `apiKey`, `serviceRoleKey` $\to$ `"[REDACTED_SECRET]"`.
- **Restricted Body Measurements:** `chest`, `waist`, `hips`, `inseam`, `bust`, `underbust`, `thigh`, `shoulder`, `neck`, `sleeve`, `weight` $\to$ `"[REDACTED_BIOMETRIC]"`.

---

## 4. Key Metrics & Service Level Indicators (SLIs)

| Metric | Target (SLO) | Measurement Method | Alert Trigger |
|---|---|---|---|
| **Size Recommendation Latency** | P95 < 25ms, P99 < 50ms | Request timing in API handlers | P95 > 100ms for 5 min |
| **Recommendation Engine Error Rate** | < 0.05% | HTTP 5xx responses on `/api/v1/fit/recommend` | > 1.0% over 5 min |
| **Partner Webhook Rejection Rate** | < 1.0% | Signature verification failures | > 5.0% over 10 min |
| **Database Latency** | < 20ms | Query response time from `/api/health` | > 100ms for 3 consecutive checks |
| **Node.js Heap Memory Saturation** | < 80% of limit | Process `memoryUsage().heapUsed` | > 85% sustained for 5 min |

---

## 5. Alerting Policies & Incident Triage Matrix

### Severity 1 (P1) — Critical Outage
- **Triggers:**
  - `/api/health` returning HTTP 503 for $> 2$ consecutive minutes.
  - Overall API 5xx rate $> 5\%$.
  - Database connection pool exhausted.
- **Notification:** PagerDuty / OpsGenie phone call to on-call engineer, immediate Slack `#incidents-p1` broadcast.
- **Target Response Time:** $< 15$ minutes.

### Severity 2 (P2) — Degraded Performance
- **Triggers:**
  - Partner webhook processing queue lag $> 10$ minutes.
  - Sizing recommendation latency P95 $> 200\text{ ms}$.
  - Rate-limit 429 spike indicating potential DDoS or credential stuffing.
- **Notification:** Slack alert to `#alerts-production`.
- **Target Response Time:** $< 1$ hour.

### Severity 3 (P3) — Non-Impacting Warning
- **Triggers:**
  - Retailer product link scraper encountering rate limits on external websites.
  - Single merchant webhook delivery failure queued for exponential retry.
- **Notification:** Slack notification to `#alerts-warnings`.
- **Target Response Time:** Next business day.

