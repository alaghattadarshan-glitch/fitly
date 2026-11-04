# FITLY — Backend Environment Variables Specification

**Document Version:** 1.0.0  
**Stage:** 12.5 (Complete Backend Migration)  
**Date:** November 4, 2026  
**Status:** Approved  

---

## 1. Environment Variable Reference

### Neon PostgreSQL Database
| Variable | Scope | Required | Description | Example |
|---|---|---|---|---|
| `DATABASE_URL` | Server | Yes (Prod) | Neon connection string with pooler and SSL | `postgres://user:pass@ep-cool-fog-123456-pooler.us-east-2.aws.neon.tech/fitly?sslmode=require` |

### Clerk Authentication
| Variable | Scope | Required | Description | Example |
|---|---|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public / Client | Yes (Prod) | Clerk frontend key | `pk_live_51M...` / `pk_test_...` |
| `CLERK_SECRET_KEY` | Server | Yes (Prod) | Clerk backend secret key | `sk_live_...` / `sk_test_...` |
| `CLERK_WEBHOOK_SECRET` | Server | Yes (Prod) | Secret for verifying Clerk webhooks | `whsec_dGVzdF9zZWNyZXQ=...` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Public / Client | No | Route for sign in | `/login` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Public / Client | No | Route for sign up | `/signup` |

### Upstash Redis Rate Limiting
| Variable | Scope | Required | Description | Example |
|---|---|---|---|---|
| `UPSTASH_REDIS_REST_URL` | Server | Yes (Prod) | Upstash REST endpoint | `https://us1-clean-corgi-32456.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | Server | Yes (Prod) | Upstash REST auth token | `AX7bACQg...` |
| `RATE_LIMIT_GLOBAL_RPM` | Server | No | Global RPM limit (default 600) | `600` |
| `RATE_LIMIT_AUTH_RPM` | Server | No | Sensitive auth RPM limit (default 60) | `60` |

### Cloudflare R2 Object Storage (Future File Storage)
| Variable | Scope | Required | Description | Example |
|---|---|---|---|---|
| `R2_ACCOUNT_ID` | Server | Optional | Cloudflare Account ID | `9a8b7c6d5e4f...` |
| `R2_ACCESS_KEY_ID` | Server | Optional | S3-compatible Access Key ID | `0123456789abcdef` |
| `R2_SECRET_ACCESS_KEY` | Server | Optional | S3-compatible Secret Key | `fedcba9876543210` |
| `R2_BUCKET_NAME` | Server | Optional | Bucket name | `fitly-production-assets` |

### Rollback & Dual-Stack Toggle
| Variable | Scope | Required | Description | Example |
|---|---|---|---|---|
| `USE_SUPABASE_BACKEND` | Server | No | When 'true', forces Supabase client | `false` |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Client | Optional | Supabase Project URL | `https://xyz.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Client | Optional | Supabase Anon Key | `eyJhb...` |

