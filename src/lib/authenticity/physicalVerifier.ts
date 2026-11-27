/**
 * FITLY Physical Product Upload & OCR Comparison Engine
 *
 * Extracts article/model numbers from user-supplied label/box/invoice text,
 * supports user OCR corrections, and flags discrepancies against marketplace
 * or official records without auto-declaring counterfeit.
 */

import { PhysicalUploadVerification } from "./types";

export function extractIdentifiersFromOcrText(text: string): {
  articleNumber: string | null;
  modelNumber: string | null;
} {
  const cleaned = text.trim();
  if (!cleaned) return { articleNumber: null, modelNumber: null };

  const artMatch =
    cleaned.match(/(?:art(?:icle)?|style|sku|model)[\s:#.-]*([A-Z0-9]{2,6}[-]?[A-Z0-9]{3,6})/i) ||
    cleaned.match(/\b([A-Z]{2}\d{4}|[A-Z0-9]{5,6}-\d{3}|\d{5}-\d{4})\b/i);

  const code = artMatch ? artMatch[1].toUpperCase() : null;
  return {
    articleNumber: code,
    modelNumber: code,
  };
}

export function evaluatePhysicalUpload(params: {
  uploadType: PhysicalUploadVerification["uploadType"];
  rawOcrText: string;
  correctedOcrText?: string | null;
  expectedArticleNumber?: string | null;
  expectedModelNumber?: string | null;
}): PhysicalUploadVerification {
  const effectiveText = (params.correctedOcrText || params.rawOcrText || "").trim();
  const { articleNumber, modelNumber } = extractIdentifiersFromOcrText(effectiveText);
  const mismatchFlags: string[] = [];

  const expected = (params.expectedArticleNumber || params.expectedModelNumber || "").trim().toUpperCase();
  if (expected && articleNumber && expected !== articleNumber) {
    mismatchFlags.push(
      `FITLY identified an article number discrepancy requiring investigation: listing/official states "${expected}" while uploaded ${params.uploadType.replace(/_/g, " ")} shows "${articleNumber}". Labels can occasionally be misread or swapped; verify OCR text before concluding.`
    );
  }

  return {
    id: `phys_${Math.random().toString(36).slice(2, 10)}`,
    uploadType: params.uploadType,
    rawOcrText: params.rawOcrText,
    correctedOcrText: params.correctedOcrText || null,
    extractedArticleNumber: articleNumber,
    extractedModelNumber: modelNumber,
    mismatchFlags,
    createdAt: new Date().toISOString(),
  };
}
