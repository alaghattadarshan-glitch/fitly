/**
 * FITLY Application Instrumentation & Startup Lifecycle Hook
 *
 * Runs once upon Next.js server initialization.
 * Validates environment credentials, checks backend configuration,
 * and ensures server secrets are secure.
 */

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateStartupEnvironment } = await import("@/lib/env");
    const { logger } = await import("@/lib/observability/logger");

    try {
      const isStrict = process.env.NODE_ENV === "production" && process.env.STRICT_ENV_VALIDATION === "true";
      const result = validateStartupEnvironment({ strict: isStrict });

      if (!result.isValid) {
        logger.warn("Application startup: Running with unconfigured external cloud credentials (fallback mode active)", {
          missingCount: result.missingRequired.length,
          missingKeys: result.missingRequired,
          backend: result.backend,
        });
      } else {
        logger.info("Application startup: All required environment credentials successfully validated", {
          backend: result.backend,
          environment: result.environment,
        });
      }
    } catch (err) {
      logger.error("Application startup: Critical credential validation failure", {
        error: String(err),
      });
      if (process.env.NODE_ENV === "production" && process.env.STRICT_ENV_VALIDATION === "true") {
        throw err;
      }
    }
  }
}

