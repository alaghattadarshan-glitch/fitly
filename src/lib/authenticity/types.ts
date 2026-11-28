/**
 * FITLY Authenticity Intelligence — Core Domain Types
 */

export type MarketplaceId =
  | "amazon_india"
  | "flipkart"
  | "myntra"
  | "ajio"
  | "official_brand"
  | "generic_ecommerce";

export type ProductDomain = "footwear" | "clothing" | "electronics" | "accessories";

export type RetrievalStatus =
  | "retrieved"
  | "partial"
  | "blocked_or_unavailable"
  | "manual_only";

export type DataOrigin =
  | "live_marketplace_data"
  | "official_brand_data"
  | "authorized_retailer_data"
  | "seeded_development_data"
  | "user_provided_information"
  | "fitly_derived_calculation"
  | "unavailable_information";

export interface FulfilmentDetails {
  sellerFulfilment: string | null;
  marketplaceFulfilment: string | null;
  flipkartAssured: boolean | null;
  logisticsInfo: string | null;
}

export interface RatingSourceRecord {
  source: string;
  ratingValue: number | null;
  ratingCount: number | null;
  reviewCount: number | null;
  retrievedAt: string;
}

export interface MarketplaceListingData {
  marketplace: MarketplaceId;
  marketplaceLabel: string;
  listingUrl: string;
  retrievalStatus: RetrievalStatus;
  retrievalNote: string;
  marketplaceListingId: string | null;
  marketplacePid: string | null;
  productTitle: string | null;
  brandName: string | null;
  productCategory: string | null;
  productDomain: ProductDomain;
  productDescription: string | null;
  productImages: string[];
  sellerName: string | null;
  sellerIdentifier: string | null;
  sellerRating: number | null;
  sellerRatingCount: number | null;
  sellerTenure: string | null;
  fulfilmentInfo: string | null;
  fulfilmentDetails?: FulfilmentDetails;
  productRating: number | null;
  ratingSources?: RatingSourceRecord[];
  ratingDiscrepancyNote?: string | null;
  productIdentifier: string | null;
  modelNumber: string | null;
  articleNumber: string | null;
  sku: string | null;
  marketplaceStyleCode?: string | null;
  brandSku?: string | null;
  brandArticleNumber?: string | null;
  brandModelNumber?: string | null;
  isDiscontinued?: boolean;
  colour: string | null;
  availableSizes: string[];
  specifications: Record<string, string>;
  mrpInr: number | null;
  listedPriceInr: number | null;
  discountText: string | null;
  rawOffers: string[];
  returnPolicy: string | null;
  warrantyInfo: string | null;
  countryOfOrigin: string | null;
  manufacturerOrImporter: string | null;
  lastCheckedAt: string;
}

export interface OfficialBrandProductRecord {
  id: string;
  brandName: string;
  productName: string;
  category: string;
  productDomain: ProductDomain;
  modelNumber: string | null;
  articleNumber: string | null;
  manufacturerSku: string | null;
  colourway: string | null;
  officialMrpInr?: number | null;
  officialCurrentPriceInr?: number | null;
  officialPromotionalPriceInr?: number | null;
  specifications: Record<string, string>;
  officialUrl: string;
  officialImageUrl: string | null;
  sourceName: string;
  dataOrigin?: DataOrigin;
  verificationStatus: "verified" | "unverified" | "disputed";
  lastVerifiedAt: string;
}

export type OfficialMatchClassification =
  | "EXACT_OFFICIAL_MATCH"
  | "PROBABLE_PRODUCT_MATCH"
  | "SIMILAR_PRODUCT_NOT_EXACT"
  | "NO_OFFICIAL_MATCH_FOUND"
  | "OFFICIAL_CATALOGUE_UNAVAILABLE"
  | "PRODUCT_DISCONTINUED"
  | "INSUFFICIENT_INFORMATION";

export interface OfficialSearchTrace {
  query: string;
  sourceName: string;
  sourceUrl: string | null;
  status: "matched" | "no_match" | "unavailable";
  retrievedAt: string;
}

export interface OfficialComparisonResult {
  matchStatus: "exact_article_match" | "partial_attribute_match" | "no_official_match_found";
  classification: OfficialMatchClassification;
  matchedProduct: OfficialBrandProductRecord | null;
  identifierMatches: string[];
  conflictingFields: string[];
  missingFields: string[];
  specificationDifferences: string[];
  matchExplanation: string;
  evidenceSource: string;
  retrievedAt: string;
  searchesExecuted?: OfficialSearchTrace[];
  imageComparison: {
    status: "compared" | "insufficient_images";
    similarityNote: string;
    domainChecks: string[];
    cautionNotice: string;
  };
}

export type SellerClassification =
  | "AUTHORIZED_SELLER_VERIFIED"
  | "SELLER_IDENTITY_VERIFIED_AUTH_UNKNOWN"
  | "AUTHORIZATION_NOT_VERIFIED"
  | "SELLER_INFORMATION_INSUFFICIENT";

export interface SellerVerificationResult {
  sellerName: string | null;
  sellerIdentifier: string | null;
  classification: SellerClassification;
  classificationLabel: string;
  warrantyEvidence: string | null;
  invoiceAvailability: string | null;
  gstin: string | null;
  importerInfo: string | null;
  returnConditions: string | null;
  verificationSources: Array<{
    sourceName: string;
    sourceType: "official_brand_directory" | "marketplace_listing" | "independent";
    sourceUrl: string | null;
    retrievedAt: string;
    exactEvidence?: string;
    verificationStatus?: "verified" | "unverified" | "disputed";
  }>;
  explanation: string;
}

export type EvidencePolarity =
  | "supporting"
  | "contradicting"
  | "missing"
  | "unverified_claim"
  | "warning";

export type EvidenceCategory =
  | "product_identity"
  | "specification"
  | "visual_comparison"
  | "seller_authorization"
  | "physical_label"
  | "warranty_invoice";

export interface AuthenticityEvidenceItem {
  id: string;
  dimension: string;
  evidenceCategory: EvidenceCategory;
  polarity: EvidencePolarity;
  summary: string;
  sourceName: string;
  sourceType:
    | "official_brand_website"
    | "official_catalogue"
    | "authorized_seller_directory"
    | "marketplace_listing"
    | "user_physical_upload"
    | "vision_ai"
    | "independent";
  sourceUrl: string | null;
  retrievedAt: string;
  isOfficialSource: boolean;
  isSellerSupplied: boolean;
  dataOrigin?: DataOrigin;
  verificationStatus: "verified" | "unverified" | "disputed";
  confidenceAndLimitations: string;
}

export type AuthenticityAssessmentOutcome =
  | "STRONG_SUPPORTING_EVIDENCE"
  | "PARTIAL_SUPPORTING_EVIDENCE"
  | "INSUFFICIENT_EVIDENCE"
  | "POTENTIAL_RISK_INDICATORS"
  | "STRONG_COUNTERFEIT_INDICATORS";

export interface PhysicalUploadVerification {
  id: string;
  uploadType:
    | "product_photo"
    | "shoe_box"
    | "article_label"
    | "size_label"
    | "tag"
    | "invoice"
    | "warranty_card"
    | "packaging";
  rawOcrText: string;
  correctedOcrText: string | null;
  extractedArticleNumber: string | null;
  extractedModelNumber: string | null;
  mismatchFlags: string[];
  createdAt: string;
}

export interface AuthenticitySizeGuidance {
  productDomain: ProductDomain;
  available: boolean;
  recommendedSize: string | null;
  alternativeSize: string | null;
  confidence: string;
  dataSource: string;
  note: string;
}

import type { PriceIntelligenceReport } from "./priceIntelligence";

export interface AuthenticityReport {
  investigationId: string;
  listing: MarketplaceListingData;
  officialComparison: OfficialComparisonResult;
  sellerVerification: SellerVerificationResult;
  priceIntelligence: PriceIntelligenceReport;
  evidenceItems: AuthenticityEvidenceItem[];
  internalEvidenceScore: number;
  scoreMethodologyNote: string;
  outcome: AuthenticityAssessmentOutcome;
  outcomeHeadline: string;
  warningsAndMissing: string[];
  recommendation: {
    verifiedSummary: string[];
    unverifiedSummary: string[];
    prePurchaseChecklist: string[];
    shouldContactBrand: boolean;
    warrantyAdvice: string;
  };
  sizeGuidance: AuthenticitySizeGuidance;
  physicalUploads: PhysicalUploadVerification[];
  stagesCompleted: Array<{ stage: string; status: "completed" | "partial" | "unavailable"; detail: string }>;
  disclaimer: string;
  adminReviewStatus: "none" | "pending_review" | "verified" | "disputed";
  createdAt: string;
}
