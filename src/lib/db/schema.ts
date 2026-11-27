/**
 * FITLY Database Schema Type Definitions
 *
 * Types for all 21 tables in the Neon PostgreSQL database.
 * Supports Clerk authentication identities and existing FITLY domain types.
 */

export interface ProfileRow {
  id: string; // UUID
  clerk_user_id: string | null;
  username?: string | null;
  password_hash?: string | null;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: "shopper" | "brand_member" | "admin";
  age?: number | null;
  gender_preference: "menswear" | "womenswear" | "unisex" | "all" | null;
  country: string | null;
  measurement_unit: "cm" | "in";
  shopping_preferences: string[];
  fit_preferences: string[];
  category_fit_preferences?: Record<string, string>;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface BodyMeasurementRow {
  id: string; // UUID
  user_id: string; // UUID
  height_cm: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  shoulder_width_cm: number | null;
  neck_cm: number | null;
  upper_arm_cm: number | null;
  sleeve_length_cm: number | null;
  inseam_cm: number | null;
  thigh_cm: number | null;
  outseam_cm: number | null;
  torso_length_cm?: number | null;
  weight_kg: number | null;
  notes?: string | null;
  measurement_unit: "cm" | "in";
  measurement_method: "manual" | "garment_ref" | "assisted";
  measurement_confidence: "unrated" | "verified" | "provisional";
  measurement_metadata: Record<string, unknown>;
  scanner_version: string | null;
  last_scan_at: string | null;
  measured_at: string;
  created_at: string;
  updated_at: string;
}

export interface BrandRow {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  website_url: string | null;
  sizing_system: string;
  sizing_notes: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  brand_id: string;
  name: string;
  sku: string | null;
  category: string;
  gender: "menswear" | "womenswear" | "unisex";
  url: string | null;
  image_url: string | null;
  sizing_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface GarmentMeasurementRow {
  id: string;
  product_id: string;
  size_label: string;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  shoulder_width_cm: number | null;
  length_cm: number | null;
  sleeve_length_cm: number | null;
  inseam_cm: number | null;
  created_at: string;
  updated_at: string;
}

export interface FitRecommendationRow {
  id: string;
  user_id: string | null;
  product_id: string;
  recommended_size: string;
  confidence_score: number;
  fit_type: string;
  dimension_breakdown: Record<string, unknown>;
  alternative_sizes: Array<{ size: string; score: number; reason: string }>;
  recommendation_metadata: Record<string, unknown>;
  created_at: string;
}

export interface ProductLinkAnalysisRow {
  id: string;
  user_id: string | null;
  url: string;
  url_hash: string;
  brand_name: string | null;
  product_name: string | null;
  status: "success" | "partial" | "unsupported" | "error";
  extracted_data: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
}

export interface FitFeedbackRow {
  id: string;
  user_id: string | null;
  recommendation_id: string | null;
  product_id: string;
  purchased_size: string;
  fit_satisfaction: "perfect" | "slightly_tight" | "slightly_loose" | "too_tight" | "too_loose";
  overall_fit: "runs_small" | "true_to_size" | "runs_large";
  dimension_feedback: Record<string, unknown>;
  purchase_outcome: "kept" | "returned" | "exchanged" | "gifted";
  return_reason: string | null;
  feedback_notes: string | null;
  created_at: string;
}

export interface FitAdjustmentRow {
  id: string;
  user_id: string;
  category: string;
  chest_adjustment_cm: number;
  waist_adjustment_cm: number;
  hips_adjustment_cm: number;
  confidence: "insufficient" | "low" | "moderate" | "high";
  sample_size: number;
  updated_at: string;
}

export interface BrandAccountRow {
  id: string;
  brand_id: string;
  account_name: string;
  account_status: "active" | "pending" | "suspended" | "archived";
  subscription_tier: "starter" | "growth" | "enterprise";
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface BrandMemberRow {
  id: string;
  brand_account_id: string;
  user_id: string;
  member_role: "owner" | "admin" | "analyst" | "viewer";
  created_at: string;
  updated_at: string;
}

export interface RetailerIntegrationRow {
  id: string;
  brand_id: string;
  platform: "shopify" | "magento" | "custom";
  status: "active" | "pending" | "error" | "disconnected";
  shop_domain: string;
  access_token_encrypted: string | null;
  webhook_secret_encrypted: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface IntegrationEventRow {
  id: string;
  integration_id: string;
  idempotency_key: string;
  event_type: string;
  payload: Record<string, unknown>;
  status: "pending" | "processed" | "failed" | "dead_letter";
  attempts: number;
  last_error: string | null;
  created_at: string;
  processed_at: string | null;
}

export interface PartnerApiKeyRow {
  id: string;
  brand_account_id: string;
  name: string;
  key_prefix: string;
  key_hash: string;
  environment: "production" | "sandbox" | "test";
  scopes: string[];
  is_active: boolean;
  rate_limit_rpm: number;
  last_used_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  revoked_at: string | null;
}

export interface PrivacyAuditLedgerRow {
  id: string;
  user_id: string | null;
  action_type: string;
  details: Record<string, unknown>;
  created_at: string;
}

