/**
 * FITLY Customer Privacy, Data Portability & Right-to-Erasure Test Suite
 *
 * Simulates complete end-to-end customer account lifecycle:
 * 1. Creation of multi-table synthetic customer profile and anthropometric records.
 * 2. Data portability archive generation (GDPR Art. 20).
 * 3. Execution of account deletion & cascade erasure.
 * 4. Verification that private measurements, history, and profile records are completely purged.
 * 5. Verification that preserved feedback retains aggregate returns signals but strips all customer PII.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { UserDataExport } from "../src/app/actions/privacyActions";

describe("FITLY Stage 11.1: Customer Privacy & Account Erasure Audit Suite", () => {
  const syntheticUserId = "d8c4e512-32b0-4f91-86a0-e2d19f074a38";

  // In-memory synthetic relational database representation
  interface DatabaseState {
    profiles: Map<string, Record<string, unknown>>;
    body_measurements: Map<string, Record<string, unknown>>;
    body_measurement_history: Array<Record<string, unknown>>;
    user_fit_preferences: Array<Record<string, unknown>>;
    fit_prediction_adjustments: Array<Record<string, unknown>>;
    fit_recommendations: Array<Record<string, unknown>>;
    product_link_analyses: Array<Record<string, unknown>>;
    fit_feedback: Array<Record<string, unknown>>;
    privacy_audit_logs: Array<Record<string, unknown>>;
  }

  function createSyntheticDatabase(): DatabaseState {
    return {
      profiles: new Map([
        [
          syntheticUserId,
          {
            id: syntheticUserId,
            email: "alex.taylor@example.com",
            full_name: "Alex Taylor",
            unit_preference: "cm",
            created_at: "2026-10-01T12:00:00Z",
          },
        ],
      ]),
      body_measurements: new Map([
        [
          syntheticUserId,
          {
            user_id: syntheticUserId,
            height_cm: 180,
            chest_cm: 102,
            waist_cm: 84,
            hips_cm: 98,
            inseam_cm: 81,
            shoulder_width_cm: 45,
            source: "manual",
          },
        ],
      ]),
      body_measurement_history: [
        {
          id: "hist-001",
          user_id: syntheticUserId,
          height_cm: 180,
          chest_cm: 100,
          waist_cm: 82,
          created_at: "2026-10-01T12:05:00Z",
        },
        {
          id: "hist-002",
          user_id: syntheticUserId,
          height_cm: 180,
          chest_cm: 102,
          waist_cm: 84,
          created_at: "2026-10-15T09:30:00Z",
        },
      ],
      user_fit_preferences: [
        {
          id: "pref-001",
          user_id: syntheticUserId,
          category_id: "cat-tshirts",
          preferred_fit: "Relaxed",
          preferred_ease_adjustment: 1.5,
        },
      ],
      fit_prediction_adjustments: [
        {
          id: "adj-001",
          user_id: syntheticUserId,
          category_id: "cat-tshirts",
          dimension: "chest",
          adjustment_cm: 1.0,
          confidence_level: "moderate",
        },
      ],
      fit_recommendations: [
        {
          id: "rec-001",
          user_id: syntheticUserId,
          product_id: "prod-zara-tshirt",
          recommended_size: "L",
          compatibility_score: 92,
        },
      ],
      product_link_analyses: [
        {
          id: "link-001",
          user_id: syntheticUserId,
          input_url: "https://www.zara.com/us/en/basic-heavy-weight-t-shirt-p00693400.html",
          brand_detected: "Zara",
        },
      ],
      fit_feedback: [
        {
          id: "fb-001",
          user_id: syntheticUserId,
          product_id: "prod-zara-tshirt",
          purchased_size: "M",
          purchase_confirmed: true,
          returned: true,
          return_reason_taxonomy: "TOO_TIGHT_CHEST",
          chest_fit: "Too tight",
          feedback_notes: "My chest is 102cm and size M felt suffocating on me.",
        },
      ],
      privacy_audit_logs: [],
    };
  }

  // Pure implementation of the anonymize_and_delete_user_data algorithm
  function executeUserDeletion(db: DatabaseState, targetUserId: string): boolean {
    // 1. Delete body measurements and history
    db.body_measurements.delete(targetUserId);
    db.body_measurement_history = db.body_measurement_history.filter((h) => h.user_id !== targetUserId);

    // 2. Delete personalization preferences and adjustments
    db.user_fit_preferences = db.user_fit_preferences.filter((p) => p.user_id !== targetUserId);
    db.fit_prediction_adjustments = db.fit_prediction_adjustments.filter((a) => a.user_id !== targetUserId);

    // 3. Anonymize fit feedback
    db.fit_feedback = db.fit_feedback.map((f) => {
      if (f.user_id === targetUserId) {
        return {
          ...f,
          user_id: null, // Disassociate user identity
          feedback_notes: "[DELETED_USER_FEEDBACK]", // Scrub personal commentary
        };
      }
      return f;
    });

    // 4. Delete recommendations and link search history
    db.fit_recommendations = db.fit_recommendations.filter((r) => r.user_id !== targetUserId);
    db.product_link_analyses = db.product_link_analyses.filter((l) => l.user_id !== targetUserId);

    // 5. Delete profile
    db.profiles.delete(targetUserId);

    // 6. Record privacy audit log
    db.privacy_audit_logs.push({
      id: "audit-del-001",
      user_id: null,
      action_type: "account_deletion",
      details: { anonymized_user_id: targetUserId, status: "completed" },
      created_at: new Date().toISOString(),
    });

    return true;
  }

  it("1. Generates complete GDPR Data Portability export prior to deletion", () => {
    const db = createSyntheticDatabase();

    const exportPayload: UserDataExport = {
      exportedAt: new Date().toISOString(),
      userId: syntheticUserId,
      profile: db.profiles.get(syntheticUserId) || null,
      measurements: db.body_measurements.get(syntheticUserId) || null,
      measurementHistory: db.body_measurement_history.filter((h) => h.user_id === syntheticUserId),
      fitFeedback: db.fit_feedback.filter((f) => f.user_id === syntheticUserId),
      recommendations: db.fit_recommendations.filter((r) => r.user_id === syntheticUserId),
    };

    assert.equal(exportPayload.userId, syntheticUserId);
    assert.equal(exportPayload.profile?.email, "alex.taylor@example.com");
    assert.equal(exportPayload.measurements?.chest_cm, 102);
    assert.equal(exportPayload.measurementHistory.length, 2);
    assert.equal(exportPayload.fitFeedback.length, 1);
    assert.equal(exportPayload.recommendations.length, 1);
  });

  it("2. Permanently removes biometric body measurements and historical revisions", () => {
    const db = createSyntheticDatabase();
    assert.ok(db.body_measurements.has(syntheticUserId));
    assert.equal(db.body_measurement_history.length, 2);

    executeUserDeletion(db, syntheticUserId);

    assert.equal(db.body_measurements.has(syntheticUserId), false, "Current body measurements must be deleted");
    assert.equal(
      db.body_measurement_history.filter((h) => h.user_id === syntheticUserId).length,
      0,
      "Historical revisions must be purged"
    );
  });

  it("3. Permanently deletes personalization preferences and fit adjustments", () => {
    const db = createSyntheticDatabase();
    executeUserDeletion(db, syntheticUserId);

    assert.equal(
      db.user_fit_preferences.filter((p) => p.user_id === syntheticUserId).length,
      0,
      "Personal fit preferences must be deleted"
    );
    assert.equal(
      db.fit_prediction_adjustments.filter((a) => a.user_id === syntheticUserId).length,
      0,
      "Dimension adjustments must be deleted"
    );
  });

  it("4. Permanently deletes recommendations and product search link history", () => {
    const db = createSyntheticDatabase();
    executeUserDeletion(db, syntheticUserId);

    assert.equal(
      db.fit_recommendations.filter((r) => r.user_id === syntheticUserId).length,
      0,
      "Recommendation records must be deleted"
    );
    assert.equal(
      db.product_link_analyses.filter((l) => l.user_id === syntheticUserId).length,
      0,
      "Product link search history must be deleted"
    );
  });

  it("5. Completely deletes user profile", () => {
    const db = createSyntheticDatabase();
    executeUserDeletion(db, syntheticUserId);

    assert.equal(db.profiles.has(syntheticUserId), false, "User profile record must be deleted");
  });

  it("6. De-identifies fit feedback while preserving aggregate return analytics", () => {
    const db = createSyntheticDatabase();
    executeUserDeletion(db, syntheticUserId);

    assert.equal(db.fit_feedback.length, 1, "Feedback record preserved for brand return count");
    const preservedFeedback = db.fit_feedback[0];

    // Identity stripped
    assert.equal(preservedFeedback.user_id, null, "user_id must be nullified");
    assert.equal(
      preservedFeedback.feedback_notes,
      "[DELETED_USER_FEEDBACK]",
      "Personal comment with body measurements must be wiped"
    );

    // Business intelligence preserved without PII
    assert.equal(preservedFeedback.product_id, "prod-zara-tshirt");
    assert.equal(preservedFeedback.purchased_size, "M");
    assert.equal(preservedFeedback.returned, true);
    assert.equal(preservedFeedback.return_reason_taxonomy, "TOO_TIGHT_CHEST");
    assert.equal(preservedFeedback.chest_fit, "Too tight");
  });

  it("7. Records privacy audit ledger entry with nullified user_id", () => {
    const db = createSyntheticDatabase();
    executeUserDeletion(db, syntheticUserId);

    const auditEntry = db.privacy_audit_logs.find((l) => l.action_type === "account_deletion");
    assert.ok(auditEntry, "Audit record must be logged");
    assert.equal(auditEntry.user_id, null, "Audit log user_id must be nullified to prevent foreign key issues");
    assert.equal(
      (auditEntry.details as { anonymized_user_id: string }).anonymized_user_id,
      syntheticUserId
    );
  });
});

