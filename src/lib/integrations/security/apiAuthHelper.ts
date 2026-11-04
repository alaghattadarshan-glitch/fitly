import { NextResponse } from "next/server";
import { authenticatePartnerKey, PartnerAuthContext } from "@/lib/integrations/security/apiKeyService";
import { PartnerApiKeyScope } from "@/types";
import { rateLimiter } from "@/lib/security/rateLimiter";
import { validateContentLength } from "@/lib/security/requestValidator";

export function extractApiKeyFromRequest(req: Request): string | null {
  // Check Authorization: Bearer <key>
  const authHeader = req.headers.get("authorization");
  if (authHeader) {
    const match = authHeader.match(/^Bearer\s+(fitly_[a-zA-Z0-9_-]+)$/i);
    if (match) return match[1];
  }

  // Check X-Api-Key: <key>
  const apiKeyHeader = req.headers.get("x-api-key");
  if (apiKeyHeader && apiKeyHeader.startsWith("fitly_")) {
    return apiKeyHeader.trim();
  }

  return null;
}

export async function requirePartnerAuth(
  req: Request,
  requiredScope?: PartnerApiKeyScope
): Promise<{ auth: PartnerAuthContext; response?: never } | { auth?: never; response: Response }> {
  // 1. Content size validation
  const sizeValidation = validateContentLength(req);
  if (!sizeValidation.isValid) {
    return {
      response: NextResponse.json(
        { error: sizeValidation.error, code: "PAYLOAD_TOO_LARGE" },
        { status: 413 }
      ),
    };
  }

  // 2. Extract and authenticate key
  const rawKey = extractApiKeyFromRequest(req);

  if (!rawKey) {
    return {
      response: NextResponse.json(
        {
          error: "Unauthorized. Missing or malformed partner API key in Authorization or X-Api-Key header.",
          code: "AUTH_MISSING_API_KEY",
        },
        { status: 401 }
      ),
    };
  }

  const { auth, error } = await authenticatePartnerKey(rawKey, requiredScope);

  if (!auth) {
    const isForbidden = error?.includes("Insufficient permissions");
    const status = isForbidden ? 403 : 401;
    const code = isForbidden ? "AUTH_INSUFFICIENT_SCOPE" : "AUTH_INVALID_KEY";

    return {
      response: NextResponse.json(
        {
          error: error || "Authentication failed.",
          code,
        },
        { status }
      ),
    };
  }

  // 3. Enforce partner rate limiting
  const rl = rateLimiter.check(auth.keyId, auth.rateLimitRpm);
  if (!rl.isAllowed) {
    return {
      response: NextResponse.json(
        {
          error: `Rate limit exceeded. Maximum ${auth.rateLimitRpm} requests per minute allowed for this key.`,
          code: "RATE_LIMIT_EXCEEDED",
          retryAfter: rl.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rl.retryAfterSeconds),
            "X-RateLimit-Limit": String(rl.limit),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(rl.resetAt),
          },
        }
      ),
    };
  }

  return { auth };
}

