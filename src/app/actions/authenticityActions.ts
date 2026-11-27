"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/clerk";
import { authenticityRepository, StoredInvestigation } from "@/lib/db/repositories/authenticityRepository";
import { fetchMarketplaceListing, ManualListingOverrides } from "@/lib/authenticity/marketplaceConnectors";
import { discoverOfficialProduct } from "@/lib/authenticity/officialDiscovery";
import { verifySeller } from "@/lib/authenticity/sellerVerifier";
import { getAuthenticitySizeGuidance } from "@/lib/authenticity/sizeBridge";
import { evaluateAuthenticityRisk } from "@/lib/authenticity/riskEngine";
import { evaluatePhysicalUpload } from "@/lib/authenticity/physicalVerifier";
import { analyzeProductImages, ImageAnalysisInput, VisionAnalysisResult } from "@/lib/authenticity/visionAnalyzer";
import { extractOcrFromImage, OcrExtractionResult } from "@/lib/authenticity/ocrExtractor";
import { AuthenticityReport, OfficialBrandProductRecord, PhysicalUploadVerification } from "@/lib/authenticity/types";

export async function analyzeProductAuthenticityAction(input: {
  url: string;
  manual?: ManualListingOverrides;
  skipNetworkFetch?: boolean;
}): Promise<{ success: boolean; report?: AuthenticityReport; error?: string }> {
  const user = await getCurrentUser();
  const fetched = await fetchMarketplaceListing({
    url: input.url,
    manual: input.manual,
    skipNetworkFetch: input.skipNetworkFetch,
  });

  if (!fetched.valid || !fetched.listing) {
    return { success: false, error: fetched.error || "Invalid product URL." };
  }

  const officialComparison = await discoverOfficialProduct(fetched.listing);
  const sellerVerification = await verifySeller(fetched.listing);
  const sizeGuidance = await getAuthenticitySizeGuidance({
    userId: user?.userId ?? null,
    listing: fetched.listing,
  });

  const investigationId = crypto.randomUUID();
  const report = evaluateAuthenticityRisk({
    investigationId,
    listing: fetched.listing,
    officialComparison,
    sellerVerification,
    sizeGuidance,
    physicalUploads: [],
  });

  await authenticityRepository.saveInvestigation(user?.userId ?? null, report);
  revalidatePath("/dashboard/authenticity");
  return { success: true, report };
}

export async function submitPhysicalVerificationAction(input: {
  investigationId: string;
  uploadType: PhysicalUploadVerification["uploadType"];
  rawOcrText: string;
  correctedOcrText?: string | null;
}): Promise<{ success: boolean; report?: AuthenticityReport; error?: string }> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please sign in to upload physical verification evidence." };
  }

  const stored = await authenticityRepository.getInvestigationForUser(input.investigationId, user.userId);
  if (!stored) {
    return { success: false, error: "Investigation not found or access denied." };
  }

  const upload = evaluatePhysicalUpload({
    uploadType: input.uploadType,
    rawOcrText: input.rawOcrText,
    correctedOcrText: input.correctedOcrText,
    expectedArticleNumber:
      stored.report.officialComparison.matchedProduct?.articleNumber || stored.report.listing.articleNumber,
    expectedModelNumber:
      stored.report.officialComparison.matchedProduct?.modelNumber || stored.report.listing.modelNumber,
  });

  await authenticityRepository.addPhysicalUpload(user.userId, input.investigationId, upload);

  const updatedReport = evaluateAuthenticityRisk({
    investigationId: stored.id,
    listing: stored.report.listing,
    officialComparison: stored.report.officialComparison,
    sellerVerification: stored.report.sellerVerification,
    sizeGuidance: stored.report.sizeGuidance,
    physicalUploads: stored.report.physicalUploads,
  });

  await authenticityRepository.saveInvestigation(user.userId, updatedReport);
  revalidatePath("/dashboard/authenticity");
  return { success: true, report: updatedReport };
}

export async function listAuthenticityHistoryAction(): Promise<StoredInvestigation[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  return authenticityRepository.listInvestigationsByUser(user.userId);
}

export async function listAdminAuthenticityQueueAction(): Promise<StoredInvestigation[]> {
  return authenticityRepository.listAllInvestigationsForAdmin();
}

export async function adminReviewAuthenticityAction(params: {
  investigationId: string;
  status: "verified" | "disputed";
  notes?: string;
}) {
  const user = await getCurrentUser();
  return authenticityRepository.reviewInvestigation({
    investigationId: params.investigationId,
    adminUserId: user?.userId || "admin",
    status: params.status,
    notes: params.notes,
  });
}

export async function analyzeUploadedImagesAction(
  input: ImageAnalysisInput
): Promise<VisionAnalysisResult> {
  return analyzeProductImages(input);
}

export async function extractOcrFromImageAction(
  imageDataUrl: string
): Promise<OcrExtractionResult> {
  return extractOcrFromImage(imageDataUrl);
}

export async function adminAddOfficialProductAction(
  input: Omit<OfficialBrandProductRecord, "id" | "lastVerifiedAt">
): Promise<OfficialBrandProductRecord> {
  const rec = await authenticityRepository.addOfficialProduct(input);
  revalidatePath("/admin/authenticity");
  return rec;
}
