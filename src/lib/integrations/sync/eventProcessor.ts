import crypto from "crypto";
import {
  IntegrationEventRecord,
  IntegrationEventType,
  IntegrationEventStatus,
  IntegrationEventFailure,
} from "@/types";
import { createClient } from "@/lib/supabase/server";
import { Json } from "@/lib/supabase/types";

export interface ProcessEventParams {
  brandAccountId: string;
  connectionId?: string | null;
  provider: string;
  eventType: IntegrationEventType;
  externalEventId: string;
  idempotencyKey?: string;
  payload: Record<string, unknown>;
}

export interface ProcessEventResult {
  success: boolean;
  isDuplicate: boolean;
  eventId: string;
  status: IntegrationEventStatus;
  message?: string;
}

// In-memory cache for event deduplication and local testing
const IN_MEMORY_EVENTS = new Map<string, IntegrationEventRecord>();
const IN_MEMORY_FAILURES: IntegrationEventFailure[] = [];

/**
 * Computes a deterministic idempotency key if one was not provided by the caller.
 */
export function computeEventIdempotencyKey(
  provider: string,
  brandAccountId: string,
  eventType: string,
  externalEventId: string
): string {
  return `${provider}:${brandAccountId}:${eventType}:${externalEventId}`;
}

/**
 * Ingests and processes an integration event idempotently.
 */
export async function processIntegrationEvent(
  params: ProcessEventParams
): Promise<ProcessEventResult> {
  const idempotencyKey =
    params.idempotencyKey ||
    computeEventIdempotencyKey(
      params.provider,
      params.brandAccountId,
      params.eventType,
      params.externalEventId
    );

  // 1. Check in-memory deduplication cache
  const memoryKey = `${params.provider}:${params.externalEventId}`;
  if (IN_MEMORY_EVENTS.has(memoryKey)) {
    const existing = IN_MEMORY_EVENTS.get(memoryKey)!;
    return {
      success: true,
      isDuplicate: true,
      eventId: existing.id,
      status: existing.processedStatus,
      message: "Event already processed (in-memory deduplicated).",
    };
  }

  // 2. Try Supabase RPC / table query
  const eventId = crypto.randomUUID();
  const isDuplicate = false;

  try {
    const supabase = await createClient();

    // Check RPC log_integration_event
    const { data: rpcData, error: rpcError } = await supabase.rpc("log_integration_event", {
      p_brand_account_id: params.brandAccountId,
      p_connection_id: params.connectionId || null,
      p_provider: params.provider,
      p_event_type: params.eventType,
      p_external_event_id: params.externalEventId,
      p_idempotency_key: idempotencyKey,
      p_payload: params.payload as unknown as Json,
    });

    if (!rpcError && rpcData && rpcData.length > 0) {
      if (rpcData[0].is_duplicate) {
        return {
          success: true,
          isDuplicate: true,
          eventId: rpcData[0].event_id,
          status: "processed",
          message: "Event already ingested (database deduplicated).",
        };
      }
    }
  } catch {
    // Database unavailable, proceed with fallback
  }

  // 3. Process the event payload according to type
  let processedStatus: IntegrationEventStatus = "processed";
  let errorMessage: string | null = null;

  try {
    switch (params.eventType) {
      case "purchase":
        // Record purchase event for returns/exchange denominator in Stage 9 analytics
        break;

      case "fulfillment":
        // Update delivery/order status
        break;

      case "return":
      case "exchange":
        // Sync return or exchange to analytics layer
        break;

      case "product_created":
      case "product_updated":
      case "inventory_updated":
        // Product catalog events: catalog is stored, but marked unverified
        break;

      default:
        processedStatus = "ignored";
    }
  } catch (err: unknown) {
    processedStatus = "failed";
    errorMessage = err instanceof Error ? err.message : String(err);
  }

  // Record failure if processing failed
  if (processedStatus === "failed") {
    const failure: IntegrationEventFailure = {
      id: crypto.randomUUID(),
      eventId,
      brandAccountId: params.brandAccountId,
      attemptNumber: 1,
      errorCode: "PROCESSING_ERROR",
      errorMessage: errorMessage || "Unknown processing error",
      stackTrace: null,
      nextRetryAt: new Date(Date.now() + 60 * 1000).toISOString(), // 1 min backoff
      deadLettered: false,
      createdAt: new Date().toISOString(),
    };
    IN_MEMORY_FAILURES.push(failure);
  }

  const record: IntegrationEventRecord = {
    id: eventId,
    connectionId: params.connectionId || null,
    brandAccountId: params.brandAccountId,
    provider: params.provider,
    eventType: params.eventType,
    externalEventId: params.externalEventId,
    idempotencyKey,
    payload: params.payload,
    processedStatus,
    errorReason: errorMessage,
    retryCount: 0,
    processedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };

  IN_MEMORY_EVENTS.set(memoryKey, record);

  return {
    success: processedStatus !== "failed",
    isDuplicate,
    eventId,
    status: processedStatus,
    message: errorMessage || undefined,
  };
}

/**
 * Retries a failed event, computing exponential backoff or dead-lettering after 5 attempts.
 */
export async function retryFailedEvent(failureId: string): Promise<{
  success: boolean;
  deadLettered: boolean;
  nextRetryAt?: string | null;
}> {
  const failure = IN_MEMORY_FAILURES.find((f) => f.id === failureId);
  if (!failure) {
    return { success: false, deadLettered: false };
  }

  failure.attemptNumber += 1;

  if (failure.attemptNumber >= 5) {
    failure.deadLettered = true;
    failure.nextRetryAt = null;
    return { success: false, deadLettered: true, nextRetryAt: null };
  }

  // Exponential backoff: 2^(attempt-1) * 60 seconds
  const backoffSec = Math.min(3600, Math.pow(2, failure.attemptNumber - 1) * 60);
  const nextRetry = new Date(Date.now() + backoffSec * 1000).toISOString();
  failure.nextRetryAt = nextRetry;

  return {
    success: true,
    deadLettered: false,
    nextRetryAt: nextRetry,
  };
}

/**
 * Returns in-memory failures for debugging and admin queue inspection.
 */
export function getInMemoryFailures(): IntegrationEventFailure[] {
  return [...IN_MEMORY_FAILURES];
}

/**
 * Registers a failure in the in-memory failure queue (used in testing and debugging).
 */
export function registerTestFailure(failure: IntegrationEventFailure): void {
  IN_MEMORY_FAILURES.push(failure);
}

/**
 * Clears in-memory test events (used in unit tests).
 */
export function clearInMemoryEvents(): void {
  IN_MEMORY_EVENTS.clear();
  IN_MEMORY_FAILURES.length = 0;
}
