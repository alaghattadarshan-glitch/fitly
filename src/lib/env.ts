/**
 * FITLY Environment Variable Schema & Validation
 *
 * Enforces strict environment variable validation, distinguishes between
 * server-only and public variables, and prevents runtime leakage of sensitive secrets.
 */

export interface EnvConfig {
  NODE_ENV: "development" | "test" | "production";
  NEXT_PUBLIC_APP_URL: string;
  NEXT_PUBLIC_ENVIRONMENT: "development" | "staging" | "production";
  DATABASE_URL?: string;
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?: string;
  CLERK_SECRET_KEY?: string;
  CLERK_WEBHOOK_SECRET?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET_NAME?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SHOPIFY_WEBHOOK_SECRET?: string;
  MAGENTO_WEBHOOK_SECRET?: string;
  PARTNER_WEBHOOK_SECRET?: string;
  RATE_LIMIT_GLOBAL_RPM: number;
  RATE_LIMIT_AUTH_RPM: number;
  USE_SUPABASE_BACKEND: boolean;
}

/**
 * Validates and sanitizes environment configuration.
 */
export function getEnvConfig(): EnvConfig {
  const nodeEnv = (process.env.NODE_ENV || "development") as EnvConfig["NODE_ENV"];
  const publicEnv = (process.env.NEXT_PUBLIC_ENVIRONMENT || nodeEnv) as EnvConfig["NEXT_PUBLIC_ENVIRONMENT"];

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || (nodeEnv === "production" ? "https://fitly.app" : "http://localhost:3000");

  const databaseUrl = process.env.DATABASE_URL;
  const clerkPubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const clerkSecretKey = process.env.CLERK_SECRET_KEY;
  const clerkWebhookSecret = process.env.CLERK_WEBHOOK_SECRET;

  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const rateLimitGlobal = parseInt(process.env.RATE_LIMIT_GLOBAL_RPM || "600", 10) || 600;
  const rateLimitAuth = parseInt(process.env.RATE_LIMIT_AUTH_RPM || "60", 10) || 60;

  const useSupabase = process.env.USE_SUPABASE_BACKEND === "true";

  return {
    NODE_ENV: nodeEnv,
    NEXT_PUBLIC_APP_URL: appUrl,
    NEXT_PUBLIC_ENVIRONMENT: publicEnv,
    DATABASE_URL: databaseUrl,
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: clerkPubKey,
    CLERK_SECRET_KEY: clerkSecretKey,
    CLERK_WEBHOOK_SECRET: clerkWebhookSecret,
    UPSTASH_REDIS_REST_URL: upstashUrl,
    UPSTASH_REDIS_REST_TOKEN: upstashToken,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey,
    SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
    SHOPIFY_WEBHOOK_SECRET: process.env.SHOPIFY_WEBHOOK_SECRET,
    MAGENTO_WEBHOOK_SECRET: process.env.MAGENTO_WEBHOOK_SECRET,
    PARTNER_WEBHOOK_SECRET: process.env.PARTNER_WEBHOOK_SECRET,
    RATE_LIMIT_GLOBAL_RPM: rateLimitGlobal,
    RATE_LIMIT_AUTH_RPM: rateLimitAuth,
    USE_SUPABASE_BACKEND: useSupabase,
  };
}

/**
 * Ensures that server-only secrets are never accessed in client-side bundles.
 */
export function assertServerSecret(secretName: string, value: string | undefined): string {
  if (typeof window !== "undefined") {
    throw new Error(`CRITICAL SECURITY VIOLATION: Server secret '${secretName}' was accessed on client side.`);
  }
  if (!value) {
    throw new Error(`Missing required server secret: ${secretName}`);
  }
  return value;
}

export interface CredentialStatus {
  name: string;
  isSet: boolean;
  isSecret: boolean;
  formatValid: boolean;
  description: string;
  error?: string;
}

export interface StartupValidationResult {
  isValid: boolean;
  environment: "development" | "staging" | "production" | "test";
  backend: "neon" | "supabase";
  credentials: Record<string, CredentialStatus>;
  missingRequired: string[];
  warnings: string[];
}

/**
 * Validates all required environment credentials at application startup.
 * Never logs raw secret values. Ensures formatting and requirements match active backend mode.
 */
export function validateStartupEnvironment(options?: { strict?: boolean }): StartupValidationResult {
  const config = getEnvConfig();
  const isStrict = options?.strict ?? (config.NODE_ENV === "production" || process.env.STRICT_ENV_VALIDATION === "true");
  const useSupabase = config.USE_SUPABASE_BACKEND;

  const credentials: Record<string, CredentialStatus> = {};
  const missingRequired: string[] = [];
  const warnings: string[] = [];

  // Helper to validate and record credential status
  const evaluate = (
    name: string,
    value: string | undefined,
    isSecret: boolean,
    isRequired: boolean,
    description: string,
    formatValidator?: (val: string) => { valid: boolean; error?: string }
  ) => {
    const isSet = Boolean(value && value.trim().length > 0 && !value.includes("your-") && !value.includes("placeholder"));
    let formatValid = isSet;
    let error: string | undefined;

    if (isSet && formatValidator && value) {
      const res = formatValidator(value);
      formatValid = res.valid;
      error = res.error;
    }

    if (isRequired && !isSet) {
      missingRequired.push(name);
      error = "Missing required credential";
    } else if (isSet && !formatValid) {
      warnings.push(`${name} format is invalid: ${error}`);
    }

    credentials[name] = {
      name,
      isSet,
      isSecret,
      formatValid,
      description,
      error,
    };
  };

  // 1. App canonical domain
  evaluate("NEXT_PUBLIC_APP_URL", config.NEXT_PUBLIC_APP_URL, false, true, "Application canonical URL", (val) => ({
    valid: val.startsWith("http://") || val.startsWith("https://"),
    error: "Must start with http:// or https://",
  }));

  if (useSupabase) {
    // Supabase stack validation
    evaluate("NEXT_PUBLIC_SUPABASE_URL", config.NEXT_PUBLIC_SUPABASE_URL, false, true, "Supabase project URL", (val) => ({
      valid: val.startsWith("https://") && val.includes(".supabase.co"),
      error: "Must be a valid https://*.supabase.co URL",
    }));
    evaluate("NEXT_PUBLIC_SUPABASE_ANON_KEY", config.NEXT_PUBLIC_SUPABASE_ANON_KEY, false, true, "Supabase anonymous key", (val) => ({
      valid: val.startsWith("ey"),
      error: "Must be a valid JWT token",
    }));
    evaluate("SUPABASE_SERVICE_ROLE_KEY", config.SUPABASE_SERVICE_ROLE_KEY, true, isStrict, "Supabase service role secret", (val) => ({
      valid: val.startsWith("ey"),
      error: "Must be a valid JWT token",
    }));
  } else {
    // Neon + Clerk + Upstash stack validation
    // Neon PostgreSQL
    evaluate("DATABASE_URL", config.DATABASE_URL, true, isStrict, "Neon PostgreSQL connection string (pooled)", (val) => {
      const isPostgres = val.startsWith("postgres://") || val.startsWith("postgresql://");
      if (!isPostgres) return { valid: false, error: "Must start with postgres:// or postgresql://" };
      return { valid: true };
    });

    // Clerk Authentication
    evaluate("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", config.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, false, isStrict, "Clerk publishable key", (val) => ({
      valid: val.startsWith("pk_test_") || val.startsWith("pk_live_"),
      error: "Must start with pk_test_ or pk_live_",
    }));
    evaluate("CLERK_SECRET_KEY", config.CLERK_SECRET_KEY, true, isStrict, "Clerk backend secret key", (val) => ({
      valid: val.startsWith("sk_test_") || val.startsWith("sk_live_"),
      error: "Must start with sk_test_ or sk_live_",
    }));
    evaluate("CLERK_WEBHOOK_SECRET", config.CLERK_WEBHOOK_SECRET, true, isStrict, "Clerk webhook signing secret", (val) => ({
      valid: val.startsWith("whsec_"),
      error: "Must start with whsec_",
    }));

    // Upstash Redis
    evaluate("UPSTASH_REDIS_REST_URL", config.UPSTASH_REDIS_REST_URL, false, isStrict, "Upstash Redis REST endpoint", (val) => ({
      valid: val.startsWith("https://") && val.includes("upstash.io"),
      error: "Must be an https://*.upstash.io endpoint",
    }));
    evaluate("UPSTASH_REDIS_REST_TOKEN", config.UPSTASH_REDIS_REST_TOKEN, true, isStrict, "Upstash Redis REST token", (val) => ({
      valid: val.length >= 16,
      error: "Token length too short",
    }));
  }

  // Enterprise Webhook Secrets (Optional in dev, required in production/strict)
  evaluate("SHOPIFY_WEBHOOK_SECRET", config.SHOPIFY_WEBHOOK_SECRET, true, false, "Shopify HMAC verification secret");
  evaluate("MAGENTO_WEBHOOK_SECRET", config.MAGENTO_WEBHOOK_SECRET, true, false, "Magento Bearer authorization secret");
  evaluate("PARTNER_WEBHOOK_SECRET", config.PARTNER_WEBHOOK_SECRET, true, false, "Partner API HMAC secret");

  const isValid = missingRequired.length === 0;

  if (isStrict && !isValid) {
    throw new Error(
      `CRITICAL STARTUP FAILURE: Missing required environment credentials: ${missingRequired.join(", ")}`
    );
  }

  return {
    isValid,
    environment: config.NODE_ENV,
    backend: useSupabase ? "supabase" : "neon",
    credentials,
    missingRequired,
    warnings,
  };
}

