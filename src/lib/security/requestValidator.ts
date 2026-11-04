/**
 * FITLY Request Validation & Security Protection
 *
 * Enforces payload size limits, prototype pollution defense,
 * and input boundary checks across API routes.
 */

export const MAX_BODY_SIZE_BYTES = 1024 * 1024; // 1 MB limit
export const MAX_AUTH_BODY_SIZE_BYTES = 64 * 1024; // 64 KB limit

/**
 * Validates that an incoming request does not exceed size limits based on Content-Length.
 */
export function validateContentLength(
  req: Request,
  maxBytes: number = MAX_BODY_SIZE_BYTES
): { isValid: boolean; error?: string } {
  const contentLength = req.headers.get("content-length");
  if (contentLength) {
    const bytes = parseInt(contentLength, 10);
    if (!isNaN(bytes) && bytes > maxBytes) {
      return {
        isValid: false,
        error: `Payload too large. Request body exceeds maximum allowed size of ${maxBytes} bytes.`,
      };
    }
  }
  return { isValid: true };
}

/**
 * Defends against prototype pollution by checking for forbidden keys (__proto__, constructor, prototype).
 */
export function hasPrototypePollution(obj: unknown): boolean {
  if (obj === null || typeof obj !== "object") return false;

  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      return true;
    }
    const val = (obj as Record<string, unknown>)[key];
    if (typeof val === "object" && val !== null) {
      if (hasPrototypePollution(val)) return true;
    }
  }
  return false;
}

/**
 * Sanitizes input string by stripping potential dangerous executable tags.
 */
export function sanitizeInputString(str: string, maxLength: number = 2048): string {
  if (!str || typeof str !== "string") return "";
  return str
    .slice(0, maxLength)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .trim();
}

