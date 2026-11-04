/**
 * FITLY Neon PostgreSQL Database Client & Connection Pool
 *
 * Implements serverless connection pooling via @neondatabase/serverless.
 * Built for Vercel Serverless Functions and Edge execution.
 *
 * Provides connection caching, parameterized query execution,
 * and graceful fallback for unconfigured environments / unit testing.
 */

import { Pool } from "@neondatabase/serverless";
import { logger } from "@/lib/observability/logger";

let poolInstance: Pool | null = null;

export function isNeonConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(
    url &&
    !url.includes("placeholder") &&
    !url.includes("your-") &&
    (url.startsWith("postgres://") || url.startsWith("postgresql://"))
  );
}

export function getDbPool(): Pool | null {
  if (!isNeonConfigured()) {
    return null;
  }

  if (!poolInstance) {
    const connectionString = process.env.DATABASE_URL!;
    poolInstance = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    poolInstance.on("error", (err: unknown) => {
      logger.error("Unexpected error on idle Neon PostgreSQL client", { error: String(err) });
    });
  }

  return poolInstance;
}

/**
 * Executes a parameterized SQL query against Neon PostgreSQL.
 * If Neon is not configured (e.g. during offline test runs), returns an empty array or throws descriptive error.
 */
export async function query<T = Record<string, unknown>>(
  sqlText: string,
  params: unknown[] = []
): Promise<T[]> {
  if (!isNeonConfigured()) {
    logger.warn("Neon DATABASE_URL is not configured. Database query was bypassed.", {
      queryPreview: sqlText.slice(0, 80),
    });
    return [] as T[];
  }

  const pool = getDbPool();
  if (!pool) {
    return [] as T[];
  }

  try {
    const res = await pool.query(sqlText, params);
    return res.rows as unknown as T[];
  } catch (error) {
    logger.error("Neon database query execution failure", {
      sql: sqlText.slice(0, 100),
      error: String(error),
    });
    throw error;
  }
}

/**
 * Closes the connection pool (used during graceful shutdown or integration test teardown).
 */
export async function closeDbPool(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}
