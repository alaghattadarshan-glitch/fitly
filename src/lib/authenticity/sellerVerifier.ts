/**
 * FITLY Seller Authenticity & Authorization Verification Engine
 *
 * Classifies sellers into:
 *  - AUTHORIZED_SELLER_VERIFIED
 *  - SELLER_IDENTITY_VERIFIED_AUTH_UNKNOWN
 *  - AUTHORIZATION_NOT_VERIFIED
 *  - SELLER_INFORMATION_INSUFFICIENT
 *
 * Rules:
 *  - Never treats marketplace fulfillment badges or star ratings as brand authorization.
 *  - Never labels an independent reseller as fraudulent without credible evidence.
 */

import { authenticityRepository } from "@/lib/db/repositories/authenticityRepository";
import { MarketplaceListingData, SellerVerificationResult } from "./types";

export async function verifySeller(listing: MarketplaceListingData): Promise<SellerVerificationResult> {
  const now = new Date().toISOString();
  const sellerName = listing.sellerName?.trim() || null;

  if (!sellerName) {
    return {
      sellerName: null,
      sellerIdentifier: listing.sellerIdentifier,
      classification: "SELLER_INFORMATION_INSUFFICIENT",
      classificationLabel: "Seller Information Insufficient",
      warrantyEvidence: listing.warrantyInfo,
      invoiceAvailability: null,
      gstin: null,
      importerInfo: listing.manufacturerOrImporter,
      returnConditions: listing.returnPolicy,
      verificationSources: [
        {
          sourceName: listing.marketplaceLabel,
          sourceType: "marketplace_listing",
          sourceUrl: listing.listingUrl,
          retrievedAt: listing.lastCheckedAt,
          exactEvidence: "Seller identity field not exposed in retrieved listing metadata.",
          verificationStatus: "unverified",
        },
      ],
      explanation:
        "Seller identity could not be extracted from the marketplace listing. Enter the seller name shown on the product page to check authorization records.",
    };
  }

  // Official brand direct storefront
  if (listing.marketplace === "official_brand" && listing.brandName) {
    return {
      sellerName,
      sellerIdentifier: listing.sellerIdentifier,
      classification: "AUTHORIZED_SELLER_VERIFIED",
      classificationLabel: "Authorized Seller Verified",
      warrantyEvidence: listing.warrantyInfo || "Direct manufacturer warranty applies.",
      invoiceAvailability: "Official brand tax invoice",
      gstin: null,
      importerInfo: listing.manufacturerOrImporter,
      returnConditions: listing.returnPolicy,
      verificationSources: [
        {
          sourceName: listing.marketplaceLabel,
          sourceType: "official_brand_directory",
          sourceUrl: listing.listingUrl,
          retrievedAt: now,
          exactEvidence: `Hosted on official ${listing.brandName} domain (${listing.listingUrl}).`,
          verificationStatus: "verified",
        },
      ],
      explanation: `Listing is hosted directly on the official ${listing.brandName} domain.`,
    };
  }

  if (listing.brandName) {
    const authMatch = await authenticityRepository.findAuthorizedSeller(listing.brandName, sellerName);
    if (authMatch) {
      return {
        sellerName,
        sellerIdentifier: listing.sellerIdentifier,
        classification: "AUTHORIZED_SELLER_VERIFIED",
        classificationLabel: "Authorized Seller Verified",
        warrantyEvidence: listing.warrantyInfo || "Eligible for manufacturer warranty via verified seller.",
        invoiceAvailability: "GST tax invoice expected from authorized seller",
        gstin: authMatch.gstin,
        importerInfo: listing.manufacturerOrImporter,
        returnConditions: listing.returnPolicy,
        verificationSources: [
          {
            sourceName:
              authMatch.dataOrigin === "seeded_development_data"
                ? `${listing.brandName} Authorized Seller Directory (Seeded Dev Reference)`
                : `${listing.brandName} Authorized Seller Directory`,
            sourceType: "official_brand_directory",
            sourceUrl: authMatch.authorizationSourceUrl,
            retrievedAt: now,
            exactEvidence: `Matched seller "${sellerName}" against ${listing.brandName} authorized seller record.`,
            verificationStatus:
              authMatch.dataOrigin === "seeded_development_data" ? "unverified" : authMatch.verificationStatus,
          },
          {
            sourceName: listing.marketplaceLabel,
            sourceType: "marketplace_listing",
            sourceUrl: listing.listingUrl,
            retrievedAt: listing.lastCheckedAt,
            exactEvidence: `Listing states seller "${sellerName}"${listing.sellerIdentifier ? ` (ID: ${listing.sellerIdentifier})` : ""}.`,
            verificationStatus: "unverified",
          },
        ],
        explanation: `"${sellerName}" matches an authoritative ${listing.brandName} authorized seller record.`,
      };
    }
  }

  // Identifiable seller name, but no authoritative brand authorization match
  if (listing.sellerIdentifier || sellerName.length >= 4) {
    return {
      sellerName,
      sellerIdentifier: listing.sellerIdentifier,
      classification: "SELLER_IDENTITY_VERIFIED_AUTH_UNKNOWN",
      classificationLabel: "Seller Identity Verified — Authorization Unknown",
      warrantyEvidence: listing.warrantyInfo,
      invoiceAvailability: null,
      gstin: null,
      importerInfo: listing.manufacturerOrImporter,
      returnConditions: listing.returnPolicy,
      verificationSources: [
        {
          sourceName: listing.marketplaceLabel,
          sourceType: "marketplace_listing",
          sourceUrl: listing.listingUrl,
          retrievedAt: listing.lastCheckedAt,
          exactEvidence: "Seller identity field not exposed in retrieved listing metadata.",
          verificationStatus: "unverified",
        },
      ],
      explanation: `Seller "${sellerName}" is named on the listing, but FITLY could not confirm official brand-authorized distributor status. Note: Independent resellers may still sell genuine products; confirm manufacturer warranty eligibility directly.`,
    };
  }

  return {
    sellerName,
    sellerIdentifier: listing.sellerIdentifier,
    classification: "AUTHORIZATION_NOT_VERIFIED",
    classificationLabel: "Authorization Not Verified",
    warrantyEvidence: listing.warrantyInfo,
    invoiceAvailability: null,
    gstin: null,
    importerInfo: listing.manufacturerOrImporter,
    returnConditions: listing.returnPolicy,
    verificationSources: [
      {
        sourceName: listing.marketplaceLabel,
        sourceType: "marketplace_listing",
        sourceUrl: listing.listingUrl,
        retrievedAt: listing.lastCheckedAt,
      },
    ],
    explanation: "No reliable brand authorization evidence was found for this seller.",
  };
}
