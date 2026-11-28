export type FitPreference = "tight" | "tailored" | "regular" | "relaxed" | "oversized";

export type GenderCategory = "menswear" | "womenswear" | "unisex";

export type MeasurementUnit = "cm" | "in";
export type WeightUnit = "kg" | "lbs";

export type CoreMeasurementKey =
  | "height_cm"
  | "chest_cm"
  | "waist_cm"
  | "hips_cm"
  | "shoulder_width_cm";

export type AdditionalMeasurementKey =
  | "neck_cm"
  | "upper_arm_cm"
  | "sleeve_length_cm"
  | "inseam_cm"
  | "thigh_cm"
  | "outseam_cm"
  | "torso_length_cm";

export type BiometricMeasurementKey = "weight_kg";

export type MeasurementKey =
  | CoreMeasurementKey
  | AdditionalMeasurementKey
  | BiometricMeasurementKey;

export type FitCategoryKey =
  | "t-shirts"
  | "shirts"
  | "hoodies"
  | "jackets"
  | "jeans"
  | "trousers"
  | "shorts"
  | "dresses"
  | "other";

export type CategoryFitLevel = "Slim" | "Regular" | "Relaxed" | "Oversized";

export type CategoryFitPreferences = Partial<Record<FitCategoryKey, CategoryFitLevel>>;

export type DataQualityStatus =
  | "verified"
  | "retailer_supplied"
  | "admin_approved"
  | "user_supplied"
  | "ai_extracted_pending_review"
  | "incomplete"
  | "outdated";

export interface BodyMeasurementsRecord {
  id: string;
  userId: string;
  heightCm: number | null;
  chestCm: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  shoulderWidthCm: number | null;
  neckCm: number | null;
  upperArmCm: number | null;
  sleeveLengthCm: number | null;
  inseamCm: number | null;
  thighCm: number | null;
  outseamCm: number | null;
  torsoLengthCm?: number | null;
  weightKg: number | null;
  notes?: string | null;
  measurementUnit: MeasurementUnit;
  measurementMethod: "manual" | "garment_ref" | "assisted";
  measurementConfidence: "unrated" | "verified" | "provisional";
  measurementMetadata?: Record<string, unknown> | null;
  scannerVersion?: string | null;
  lastScanAt?: string | null;
  measuredAt: string;
  createdAt: string;
  updatedAt: string;
}

export type ConfidenceCategory =
  | "HIGH CONFIDENCE"
  | "MODERATE CONFIDENCE"
  | "LOW CONFIDENCE"
  | "MANUAL MEASUREMENT REQUIRED";

export type EstimationProvenance =
  | "AI ESTIMATE"
  | "MANUALLY VERIFIED"
  | "MANUAL MEASUREMENT REQUIRED";

export interface NormalizedLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface LandmarkAnalysis {
  landmarks: NormalizedLandmark[];
  isFullBodyVisible: boolean;
  isShouldersLevel: boolean;
  isHipsLevel: boolean;
  averageConfidence: number;
  postureAssessment: string;
  framingScore: number; // 0 - 100
  pixelToCmScale?: number;
  detectedHeightPx?: number;
}

export interface EstimatedDimension {
  key: MeasurementKey;
  label: string;
  estimatedValueCm: number | null;
  confidence: ConfidenceCategory;
  provenance: EstimationProvenance;
  uncertaintyExplanation: string;
  userCorrectionCm?: number | null;
  useEstimate: boolean;
  existingValueCm?: number | null;
}

export interface ScanSessionResult {
  heightCm: number;
  frontLandmarks: NormalizedLandmark[] | null;
  sideLandmarks: NormalizedLandmark[] | null;
  frontQualityScore: number;
  sideQualityScore: number;
  scaleCmPerPixel: number;
  estimates: Record<MeasurementKey, EstimatedDimension>;
  scannedAt: string;
}

export interface MeasurementGuidance {
  key: MeasurementKey;
  label: string;
  category: "core" | "additional" | "optional";
  unitCategory: "length" | "weight";
  shortDescription: string;
  instructions: string;
  tapePlacement: string;
  bodyPosture: string;
  commonMistakes: string[];
  minCm: number;
  maxCm: number;
  minIn: number;
  maxIn: number;
  minWeight?: number; // kg
  maxWeight?: number; // kg
}

export interface MeasurementSnapshot {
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
  weight_kg: number | null;
  measurement_unit: MeasurementUnit;
  measured_at?: string;
  snapshot_at: string;
  [key: string]: unknown;
}

export interface BodyMeasurementHistoryRecord {
  id: string;
  userId: string;
  snapshot: MeasurementSnapshot;
  changedAt: string;
}

export interface MeasurementDelta {
  key: MeasurementKey;
  label: string;
  currentDisplayValue: number | null;
  previousDisplayValue: number | null;
  unit: string;
  deltaDisplay: number;
  hasChanged: boolean;
  direction: "increase" | "decrease" | "unchanged" | "added" | "removed";
}

export interface ProfileCompletionStats {
  percentage: number;
  isReadyForMatching: boolean;
  coreCompletedCount: number;
  coreTotalCount: number;
  additionalCompletedCount: number;
  additionalTotalCount: number;
  totalCompletedCount: number;
  totalFieldsCount: number;
  missingCoreKeys: CoreMeasurementKey[];
}

export type BodyMeasurements = BodyMeasurementsRecord;

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  genderPreference?: GenderCategory | null;
  country?: string | null;
  measurementUnit?: "cm" | "in";
  shoppingPreferences?: string[];
  fitPreferences?: string[];
  onboardingCompleted: boolean;
  measurements?: BodyMeasurements;
  createdAt: string;
  updatedAt: string;
}

export interface BrandInfo {
  id: string;
  name: string;
  slug: string;
  country: string;
  category: "fast_fashion" | "contemporary" | "athleisure" | "luxury" | "denim";
  sizingTendency: "runs_small" | "true_to_size" | "runs_large";
  description: string;
  website: string;
  popularCategories: string[];
}

export interface BrandSizeComparison {
  brand: string;
  brandSlug: string;
  recommendedSize: string;
  fitFeel: "Slim & Tailored" | "Exact Fit" | "Comfort Fit" | "Slightly Loose";
  confidenceScore: number; // 0 - 100
  sizeNote: string;
  dimensionalComparison: {
    chestTolerance: string;
    waistTolerance: string;
    lengthNote: string;
  };
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: "general" | "measurements" | "brands" | "privacy" | "retailers";
}

export interface PricingPlan {
  id: string;
  name: string;
  tier: "shopper_free" | "shopper_pro" | "brand_enterprise";
  priceMonthly: number;
  priceAnnually?: number;
  currency: string;
  targetAudience: "shoppers" | "brands";
  description: string;
  features: string[];
  ctaLabel: string;
  ctaHref: string;
  isPopular?: boolean;
}

// ====================================================================
// Stage 5: Brand Sizing Intelligence Types
// ====================================================================

export type VerificationStatus =
  | "verified"
  | "unverified"
  | "pending_review"
  | "rejected";

export type MeasurementType =
  | "garment_circumference"
  | "garment_flat_width"
  | "body_measurements"
  | "recommended_body_measurements";

export type FitType =
  | "Slim"
  | "Regular"
  | "Relaxed"
  | "Oversized"
  | "Athletic"
  | "Tailored";

export type StretchLevel = "None" | "Low" | "Medium" | "High";

export type DataSourceType =
  | "Official brand size chart"
  | "Official product specification"
  | "Manufacturer data"
  | "Manually measured garment"
  | "User submitted"
  | "Imported catalog";

export interface Brand {
  id: string;
  name: string;
  slug: string;
  websiteUrl: string | null;
  logoUrl: string | null;
  countryOfOrigin: string | null;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  productCount?: number;
  verifiedProductCount?: number;
}

export interface ClothingCategory {
  id: string;
  name: string;
  slug: string;
  parentCategoryId: string | null;
  description: string | null;
  createdAt: string;
}

export interface Product {
  id: string;
  brandId: string;
  categoryId: string;
  productName: string;
  productSlug: string | null;
  productUrl: string | null;
  productImageUrl: string | null;
  productCode: string | null;
  genderCategory: "menswear" | "womenswear" | "unisex" | null;
  fitType: FitType | null;
  fabricComposition: Record<string, number | string>;
  stretchLevel: StretchLevel | null;
  productDescription: string | null;
  dataSource: string | null;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  brand?: Brand;
  category?: ClothingCategory;
  sizes?: GarmentSize[];
  dataSources?: SizingDataSource[];
}

export interface GarmentSize {
  id: string;
  productId: string;
  sizeLabel: string;
  sizeSystem: string | null;
  sortOrder: number;
  isAvailable: boolean;
  createdAt: string;
  measurements?: GarmentMeasurement | null;
}

export interface GarmentMeasurement {
  id: string;
  garmentSizeId: string;
  chestCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
  shoulderWidthCm: number | null;
  garmentLengthCm: number | null;
  sleeveLengthCm: number | null;
  inseamCm: number | null;
  thighCm: number | null;
  riseCm: number | null;
  neckCm: number | null;
  measurementType: MeasurementType;
  measurementNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SizingDataSource {
  id: string;
  productId: string | null;
  sourceName: string;
  sourceUrl: string | null;
  sourceType: DataSourceType;
  verificationStatus: VerificationStatus;
  collectedAt: string;
  lastVerifiedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export type GarmentMeasurementField =
  | "chest_cm"
  | "waist_cm"
  | "hip_cm"
  | "shoulder_width_cm"
  | "garment_length_cm"
  | "sleeve_length_cm"
  | "inseam_cm"
  | "thigh_cm"
  | "rise_cm"
  | "neck_cm";

export interface CategoryMeasurementRule {
  categorySlug: string;
  categoryName: string;
  primaryFields: GarmentMeasurementField[];
  secondaryFields: GarmentMeasurementField[];
  description: string;
}

// ====================================================================
// STAGE 7: PRODUCT LINK INTELLIGENCE TYPES
// ====================================================================

export type IdentificationStatus =
  | "identified"
  | "partial"
  | "not_found"
  | "blocked"
  | "invalid_url"
  | "unsupported_retailer";

export type MatchingStatus =
  | "exact_match"
  | "strong_match"
  | "possible_match"
  | "no_match"
  | "manual_entry";

export type RetailerTrustStatus =
  | "official_brand_verified"
  | "recognized_authorized_retailer"
  | "unknown_third_party_retailer"
  | "unverified_or_suspicious";

export type CatalogStatus =
  | "exact_product_match"
  | "probable_product_match"
  | "similar_product"
  | "not_in_catalog"
  | "catalog_unavailable"
  | "identification_incomplete";

export interface ExtractedProductMetadata {
  brandName: string | null;
  productName: string | null;
  description: string | null;
  productUrl: string;
  imageUrl: string | null;
  images?: string[];
  sku: string | null;
  productId?: string | null;
  referenceCode?: string | null;
  articleNumber?: string | null;
  colour?: string | null;
  material?: string | null;
  sizeGuideUrl?: string | null;
  category: string | null;
  availableSizes: string[];
  fitType: string | null;
  fabricComposition: Record<string, number> | null;
  stretchLevel: StretchLevel | null;
  price?: { amount: number; currency: string } | null;
  source: "exact_db" | "schema_org" | "open_graph" | "retailer_adapter" | "html_meta" | "manual";
  rawSpecifications?: Record<string, string>;
}

export interface ProductLinkAnalysis {
  id: string;
  userId: string;
  submittedUrl: string;
  normalizedUrl: string;
  retailerDomain: string;
  productId: string | null;
  recommendationId: string | null;
  identificationStatus: IdentificationStatus;
  matchingStatus: MatchingStatus;
  matchingScore: number | null;
  extractedMetadata: ExtractedProductMetadata;
  errorCode: string | null;
  createdAt: string;
  updatedAt: string;
}

// ====================================================================
// STAGE 8: FIT PREDICTION & PERSONALIZATION TYPES
// ====================================================================

export type FitFeedbackRating =
  | "Perfect"
  | "Slightly tight"
  | "Too tight"
  | "Slightly loose"
  | "Too loose"
  | "Unsure";

export type DimensionalFitRating =
  | "Perfect"
  | "Slightly tight"
  | "Too tight"
  | "Slightly loose"
  | "Too loose"
  | "Not applicable"
  | "Unsure";

export type PersonalizationConfidence =
  | "insufficient"
  | "low"
  | "moderate"
  | "high";

export interface FitFeedback {
  id: string;
  userId: string;
  recommendationId: string | null;
  productId: string | null;
  purchasedSize: string;
  purchaseConfirmed: boolean;
  returned: boolean;
  exchanged: boolean;
  overallFit: FitFeedbackRating;
  chestFit: DimensionalFitRating | null;
  waistFit: DimensionalFitRating | null;
  hipFit: DimensionalFitRating | null;
  shoulderFit: DimensionalFitRating | null;
  sleeveFit: DimensionalFitRating | null;
  lengthFit: DimensionalFitRating | null;
  inseamFit: DimensionalFitRating | null;
  fabricComfort: string | null;
  feedbackNotes: string | null;
  feedbackSource: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserFitPreference {
  id: string;
  userId: string;
  categoryId: string | null;
  preferredFit: FitPreference;
  preferredEaseAdjustment: number;
  preferenceConfidence: PersonalizationConfidence;
  feedbackCount: number;
  updatedAt: string;
}

export interface FitPredictionAdjustment {
  id: string;
  userId: string;
  categoryId: string | null;
  dimension: string;
  adjustmentCm: number;
  supportingFeedbackCount: number;
  confidenceLevel: PersonalizationConfidence;
  algorithmVersion: string;
  createdAt: string;
  updatedAt: string;
}

// ====================================================================
// STAGE 9: BRAND ANALYTICS & RETURNS REDUCTION INTELLIGENCE
// ====================================================================

export type BrandMemberRole = "owner" | "admin" | "analyst" | "viewer";
export type BrandAccountStatus = "active" | "pending" | "suspended" | "archived";
export type BrandSubscriptionTier = "starter" | "growth" | "enterprise";

export interface BrandAccount {
  id: string;
  brandId: string;
  accountName: string;
  accountStatus: BrandAccountStatus;
  subscriptionTier: BrandSubscriptionTier;
  settings?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface BrandMember {
  id: string;
  brandAccountId: string;
  userId: string;
  memberRole: BrandMemberRole;
  createdAt: string;
  updatedAt: string;
  userEmail?: string;
}

export type ReturnReasonTaxonomy =
  | "too_small"
  | "too_large"
  | "too_tight"
  | "too_loose"
  | "incorrect_length"
  | "shoulder_mismatch"
  | "unexpected_garment_fit"
  | "fabric_comfort"
  | "non_fit_related"
  | "unknown_reason";

export interface BrandAnalyticsKPIs {
  totalRecommendations: number;
  totalFeedbackSubmissions: number;
  confirmedPurchases: number;
  reportedReturns: number;
  reportedExchanges: number;
  overallSatisfactionRate: number | null;
  fitRelatedReturnRate: number | null;
  fitRelatedExchangeRate: number | null;
  feedbackResponseRate: number | null;
  distinctShopperCohortSize: number;
  isPrivacySuppressed: boolean;
  dataLimitationsNotice?: string;
}

export interface ProductFitAnalyticsItem {
  productId: string;
  productName: string;
  categoryName: string;
  styleCode: string | null;
  availableSizes: string[];
  recommendationsCount: number;
  confirmedPurchasesCount: number;
  feedbackCount: number;
  satisfactionRate: number | null;
  returnRate: number | null;
  exchangeRate: number | null;
  topTightDimension: string | null;
  topLooseDimension: string | null;
  isPrivacySuppressed: boolean;
}

export interface CategoryFitAnalyticsItem {
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  recommendationsCount: number;
  confirmedPurchasesCount: number;
  feedbackCount: number;
  satisfactionRate: number | null;
  returnRate: number | null;
  isPrivacySuppressed: boolean;
}

export interface SizeFitAnalyticsItem {
  sizeLabel: string;
  recommendationsCount: number;
  feedbackCount: number;
  tightCount: number;
  looseCount: number;
  perfectCount: number;
  isPrivacySuppressed: boolean;
}

export interface ReturnsAnalyticsBreakdown {
  totalReturns: number;
  fitRelatedReturns: number;
  nonFitRelatedReturns: number;
  unknownReasonReturns: number;
  fitRelatedExchanges: number;
  reasonDistribution: Record<ReturnReasonTaxonomy, number>;
  dimensionDiscrepancies: Array<{
    dimension: string;
    tightCount: number;
    looseCount: number;
  }>;
  isPrivacySuppressed: boolean;
}

export interface BrandInsightRecommendation {
  id: string;
  title: string;
  category: "specification_review" | "sizing_curve" | "quality_alert" | "data_collection";
  supportingMetric: string;
  observationCount: number;
  confidenceLevel: "high" | "moderate" | "low";
  suggestedAction: string;
  dataLimitations: string;
}

export type BrandReportType =
  | "products"
  | "categories"
  | "returns"
  | "sizes"
  | "monthly_summary";

// ====================================================================
// STAGE 10: ENTERPRISE B2B RETAILER INTEGRATIONS & WEBHOOKS
// ====================================================================

export type IntegrationProvider =
  | "shopify"
  | "magento"
  | "custom"
  | "salesforce"
  | "bigcommerce";

export type ConnectionStatus =
  | "connected"
  | "disconnected"
  | "degraded"
  | "error";

export type PartnerApiKeyScope =
  | "recommend:read"
  | "catalog:read"
  | "catalog:write"
  | "events:write"
  | "analytics:read";

export type PartnerApiKeyEnvironment = "production" | "sandbox" | "test";

export interface PartnerApiKey {
  id: string;
  brandAccountId: string;
  name: string;
  keyPrefix: string;
  environment: PartnerApiKeyEnvironment;
  scopes: PartnerApiKeyScope[];
  isActive: boolean;
  rateLimitRpm: number;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  revokedAt: string | null;
}

export interface CreatedPartnerApiKeyResult {
  apiKey: PartnerApiKey;
  secretKey: string; // Only returned once on initial generation
}

export interface IntegrationConnection {
  id: string;
  brandAccountId: string;
  provider: IntegrationProvider;
  connectionStatus: ConnectionStatus;
  shopDomain: string | null;
  apiEndpoint: string | null;
  webhookSecret?: string | null;
  settings: Record<string, unknown>;
  lastSyncedAt: string | null;
  lastHealthCheckAt: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export type IntegrationEventType =
  | "purchase"
  | "fulfillment"
  | "return"
  | "exchange"
  | "product_created"
  | "product_updated"
  | "inventory_updated"
  | "app_uninstalled";

export type IntegrationEventStatus =
  | "pending"
  | "processed"
  | "failed"
  | "ignored";

export interface IntegrationEventRecord {
  id: string;
  connectionId: string | null;
  brandAccountId: string;
  provider: string;
  eventType: IntegrationEventType;
  externalEventId: string;
  idempotencyKey: string;
  payload: Record<string, unknown>;
  processedStatus: IntegrationEventStatus;
  errorReason: string | null;
  retryCount: number;
  processedAt: string | null;
  createdAt: string;
}

export interface IntegrationSyncLog {
  id: string;
  connectionId: string;
  syncType: "catalog_import" | "webhook_batch" | "historical_orders" | "health_check";
  status: "in_progress" | "completed" | "partial" | "failed";
  recordsProcessed: number;
  recordsFailed: number;
  details: Record<string, unknown>;
  startedAt: string;
  completedAt: string | null;
}

export interface IntegrationEventFailure {
  id: string;
  eventId: string;
  brandAccountId: string;
  attemptNumber: number;
  errorCode: string | null;
  errorMessage: string;
  stackTrace: string | null;
  nextRetryAt: string | null;
  deadLettered: boolean;
  createdAt: string;
}

export interface PartnerRecommendRequest {
  customerConsentToken: string;
  productId: string;
  fitPreference?: FitPreference;
  externalCustomerId?: string;
}

export interface PartnerRecommendResponse {
  status: "recommended" | "no_recommendation";
  productId: string;
  recommendedSize: string | null;
  alternativeSize: string | null;
  confidenceLevel: "high" | "moderate" | "low";
  compatibilityScore: number | null;
  fitExplanation: string;
  personalizedAdjustmentsApplied: boolean;
  dataLimitationsNotice?: string;
}

export interface WebhookVerificationResult {
  isValid: boolean;
  reason?: string;
}





