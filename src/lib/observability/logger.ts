/**
 * FITLY Structured Observability Logger
 *
 * Emits JSON-structured logs with automatic correlation IDs and
 * strict redaction of biometric data, passwords, API tokens, and secrets.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const SENSITIVE_KEYS = new Set([
  "password",
  "secret",
  "key_hash",
  "rawkey",
  "secretkey",
  "apikey",
  "token",
  "accesstoken",
  "authorization",
  "cookie",
  "customerconsenttoken",
  // Biometric customer measurements:
  "chest_cm",
  "waist_cm",
  "hips_cm",
  "shoulder_width_cm",
  "neck_cm",
  "upper_arm_cm",
  "sleeve_length_cm",
  "inseam_cm",
  "thigh_cm",
  "outseam_cm",
  "weight_kg",
  "height_cm",
]);

/**
 * Recursively redacts sensitive fields from objects before logging.
 */
export function redactSensitiveData(data: unknown): unknown {
  if (data === null || data === undefined) return data;
  if (typeof data !== "object") return data;

  if (Array.isArray(data)) {
    return data.map((item) => redactSensitiveData(item));
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(data as Record<string, unknown>)) {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_KEYS.has(lowerKey)) {
      sanitized[key] = "[REDACTED]";
    } else if (typeof val === "object" && val !== null) {
      sanitized[key] = redactSensitiveData(val);
    } else {
      sanitized[key] = val;
    }
  }

  return sanitized;
}

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  correlationId?: string;
  message: string;
  context?: Record<string, unknown>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

class Logger {
  private formatEntry(
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
    err?: unknown,
    correlationId?: string
  ): StructuredLogEntry {
    const entry: StructuredLogEntry = {
      timestamp: new Date().toISOString(),
      level,
      correlationId: correlationId || (typeof context?.correlationId === "string" ? context.correlationId : undefined),
      message,
    };

    if (context) {
      const sanitizedContext = redactSensitiveData(context) as Record<string, unknown>;
      delete sanitizedContext.correlationId;
      if (Object.keys(sanitizedContext).length > 0) {
        entry.context = sanitizedContext;
      }
    }

    if (err instanceof Error) {
      entry.error = {
        name: err.name,
        message: err.message,
        stack: process.env.NODE_ENV !== "production" ? err.stack : undefined,
      };
    } else if (err) {
      entry.error = {
        name: "UnknownError",
        message: String(err),
      };
    }

    return entry;
  }

  private write(entry: StructuredLogEntry) {
    const json = JSON.stringify(entry);
    if (entry.level === "error") {
      console.error(json);
    } else if (entry.level === "warn") {
      console.warn(json);
    } else {
      console.log(json);
    }
  }

  debug(message: string, context?: Record<string, unknown>, correlationId?: string) {
    if (process.env.NODE_ENV !== "production") {
      this.write(this.formatEntry("debug", message, context, undefined, correlationId));
    }
  }

  info(message: string, context?: Record<string, unknown>, correlationId?: string) {
    this.write(this.formatEntry("info", message, context, undefined, correlationId));
  }

  warn(message: string, context?: Record<string, unknown>, correlationId?: string) {
    this.write(this.formatEntry("warn", message, context, undefined, correlationId));
  }

  error(message: string, err?: unknown, context?: Record<string, unknown>, correlationId?: string) {
    this.write(this.formatEntry("error", message, context, err, correlationId));
  }
}

export const logger = new Logger();

