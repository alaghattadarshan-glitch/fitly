/**
 * FITLY AI Size Chart Analyzer
 *
 * Interprets raw brand size charts (Markdown tables, CSV, plain text, or JSON)
 * into FITLY's standardized garment/body measurement schema.
 *
 * Rules:
 *  - Never invents missing measurements.
 *  - Clearly distinguishes body_chart vs garment_actual vs garment_flat.
 *  - Flags missing values, unusual jumps, and unit inconsistencies.
 *  - Always marks extracted data as awaiting admin/retailer review before publishing.
 */

import { runStructuredAI } from "./provider";
import { DataQualityStatus, StretchLevel } from "@/types";
import { INCH_IN_CM } from "@/lib/measurements";

export type ChartMeasurementType = "body_chart" | "garment_actual" | "garment_flat";

export interface StandardizedSizeEntry {
  sizeLabel: string;
  chestCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
  shoulderWidthCm: number | null;
  garmentLengthCm: number | null;
  sleeveLengthCm: number | null;
  inseamCm: number | null;
}

export interface SizeChartAnalysisResult {
  brandName: string;
  productName: string;
  category: string;
  measurementType: ChartMeasurementType;
  detectedUnit: "cm" | "in";
  entries: StandardizedSizeEntry[];
  missingDimensions: string[];
  qualityWarnings: string[];
  dataQualityStatus: DataQualityStatus;
  requiresAdminReview: true;
}

export interface AnalyzeSizeChartInput {
  brandName: string;
  productName: string;
  category: string;
  rawChartText: string;
  fabricComposition?: string;
  stretchLevel?: StretchLevel;
  hintMeasurementType?: ChartMeasurementType;
}

const VALID_TYPES: ChartMeasurementType[] = ["body_chart", "garment_actual", "garment_flat"];

function toPositiveNumberOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = typeof val === "number" ? val : parseFloat(String(val).replace(/[^\d.]/g, ""));
  if (isNaN(num) || num <= 0) return null;
  return Number(num.toFixed(1));
}

function detectUnitFromText(text: string): "cm" | "in" {
  const lower = text.toLowerCase();
  const inMatches = (lower.match(/\b(in|inch|inches|")\b/g) || []).length;
  const cmMatches = (lower.match(/\b(cm|centimeter|centimeters)\b/g) || []).length;
  if (inMatches > cmMatches) return "in";
  return "cm";
}

function detectMeasurementType(text: string, hint?: ChartMeasurementType): ChartMeasurementType {
  if (hint && VALID_TYPES.includes(hint)) return hint;
  const lower = text.toLowerCase();
  if (lower.includes("pit to pit") || lower.includes("pit-to-pit") || lower.includes("half chest") || lower.includes("flat")) {
    return "garment_flat";
  }
  if (lower.includes("body") || lower.includes("your chest") || lower.includes("to fit")) {
    return "body_chart";
  }
  return "garment_actual";
}

function normalizeColumnKey(header: string): keyof Omit<StandardizedSizeEntry, "sizeLabel"> | "sizeLabel" | null {
  const h = header.toLowerCase().trim();
  if (h === "size" || h.includes("size label")) return "sizeLabel";
  if (h.includes("chest") || h.includes("bust") || h.includes("pit")) return "chestCm";
  if (h.includes("waist")) return "waistCm";
  if (h.includes("hip") || h.includes("seat")) return "hipCm";
  if (h.includes("shoulder")) return "shoulderWidthCm";
  if (h.includes("sleeve")) return "sleeveLengthCm";
  if (h.includes("inseam") || h.includes("inside leg")) return "inseamCm";
  if (h.includes("length")) return "garmentLengthCm";
  return null;
}

export function deterministicParseSizeChart(input: AnalyzeSizeChartInput): SizeChartAnalysisResult {
  const unit = detectUnitFromText(input.rawChartText);
  const measurementType = detectMeasurementType(input.rawChartText, input.hintMeasurementType);
  const warnings: string[] = [];

  const lines = input.rawChartText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^\|?[\s:-]+\|?$/.test(l));

  const entries: StandardizedSizeEntry[] = [];

  if (lines.length >= 2) {
    const splitRow = (line: string) => {
      if (line.includes("|")) {
        return line
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      }
      if (line.includes("\t")) return line.split("\t").map((c) => c.trim());
      if (line.includes(",")) return line.split(",").map((c) => c.trim());
      return line.split(/\s{2,}/).map((c) => c.trim());
    };

    const headers = splitRow(lines[0]).map(normalizeColumnKey);
    const sizeIdx = headers.indexOf("sizeLabel");

    for (let i = 1; i < lines.length; i++) {
      const cells = splitRow(lines[i]);
      if (cells.length === 0) continue;

      const sizeLabel = (sizeIdx >= 0 ? cells[sizeIdx] : cells[0])?.trim();
      if (!sizeLabel) continue;

      const row: StandardizedSizeEntry = {
        sizeLabel,
        chestCm: null,
        waistCm: null,
        hipCm: null,
        shoulderWidthCm: null,
        garmentLengthCm: null,
        sleeveLengthCm: null,
        inseamCm: null,
      };

      headers.forEach((colKey, idx) => {
        if (!colKey || colKey === "sizeLabel" || idx >= cells.length) return;
        const parsed = toPositiveNumberOrNull(cells[idx]);
        if (parsed !== null) {
          const cmVal = unit === "in" ? Number((parsed * INCH_IN_CM).toFixed(1)) : parsed;
          row[colKey] = cmVal;
        }
      });

      entries.push(row);
    }
  }

  // Validate data quality & detect anomalies
  const missingDimensions: string[] = [];
  if (entries.length === 0) {
    warnings.push("No valid size rows could be parsed from the supplied input.");
  } else {
    const checkCol = (key: keyof Omit<StandardizedSizeEntry, "sizeLabel">, label: string) => {
      if (entries.every((e) => e[key] === null)) {
        missingDimensions.push(label);
      }
    };
    const catLower = input.category.toLowerCase();
    if (catLower.includes("trouser") || catLower.includes("jean") || catLower.includes("short")) {
      checkCol("waistCm", "Waist");
      checkCol("hipCm", "Hip");
      checkCol("inseamCm", "Inseam");
    } else {
      checkCol("chestCm", "Chest");
      checkCol("shoulderWidthCm", "Shoulder Width");
      checkCol("garmentLengthCm", "Garment Length");
    }

    // Check monotonic progression & flat measurement ambiguity
    for (let i = 1; i < entries.length; i++) {
      const prev = entries[i - 1];
      const curr = entries[i];
      if (prev.chestCm !== null && curr.chestCm !== null && curr.chestCm < prev.chestCm) {
        warnings.push(
          `Non-monotonic chest progression between ${prev.sizeLabel} (${prev.chestCm} cm) and ${curr.sizeLabel} (${curr.chestCm} cm).`
        );
      }
      if (prev.waistCm !== null && curr.waistCm !== null && curr.waistCm < prev.waistCm) {
        warnings.push(
          `Non-monotonic waist progression between ${prev.sizeLabel} (${prev.waistCm} cm) and ${curr.sizeLabel} (${curr.sizeLabel} ${curr.waistCm} cm).`
        );
      }
    }

    const sampleChest = entries.find((e) => e.chestCm !== null)?.chestCm;
    if (sampleChest !== undefined && sampleChest !== null && sampleChest < 70 && measurementType !== "garment_flat") {
      warnings.push(
        `Chest value (${sampleChest} cm) looks like a flat half-chest measurement rather than full circumference. Verify measurement type.`
      );
    }
  }

  return {
    brandName: input.brandName,
    productName: input.productName,
    category: input.category,
    measurementType,
    detectedUnit: unit,
    entries,
    missingDimensions,
    qualityWarnings: warnings,
    dataQualityStatus: "ai_extracted_pending_review",
    requiresAdminReview: true,
  };
}

function validateAIExtraction(raw: unknown, input: AnalyzeSizeChartInput): SizeChartAnalysisResult | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.entries)) return null;

  const measurementType = VALID_TYPES.includes(obj.measurementType as ChartMeasurementType)
    ? (obj.measurementType as ChartMeasurementType)
    : detectMeasurementType(input.rawChartText, input.hintMeasurementType);

  const detectedUnit = obj.detectedUnit === "in" ? "in" : "cm";

  const entries: StandardizedSizeEntry[] = [];
  for (const item of obj.entries) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const sizeLabel = typeof r.sizeLabel === "string" ? r.sizeLabel.trim() : "";
    if (!sizeLabel) continue;
    entries.push({
      sizeLabel,
      chestCm: toPositiveNumberOrNull(r.chestCm),
      waistCm: toPositiveNumberOrNull(r.waistCm),
      hipCm: toPositiveNumberOrNull(r.hipCm),
      shoulderWidthCm: toPositiveNumberOrNull(r.shoulderWidthCm),
      garmentLengthCm: toPositiveNumberOrNull(r.garmentLengthCm),
      sleeveLengthCm: toPositiveNumberOrNull(r.sleeveLengthCm),
      inseamCm: toPositiveNumberOrNull(r.inseamCm),
    });
  }

  return {
    brandName: input.brandName,
    productName: input.productName,
    category: input.category,
    measurementType,
    detectedUnit,
    entries,
    missingDimensions: Array.isArray(obj.missingDimensions)
      ? obj.missingDimensions.filter((x): x is string => typeof x === "string")
      : [],
    qualityWarnings: Array.isArray(obj.qualityWarnings)
      ? obj.qualityWarnings.filter((x): x is string => typeof x === "string")
      : [],
    dataQualityStatus: "ai_extracted_pending_review",
    requiresAdminReview: true,
  };
}

/**
 * Analyzes a raw brand size chart using the configured AI provider with
 * strict schema validation and deterministic fallback.
 */
export async function analyzeSizeChart(input: AnalyzeSizeChartInput) {
  const systemPrompt = `You are FITLY's Brand Size Chart Normalization Analyst.
Convert the provided raw size chart into JSON matching:
{
  "measurementType": "body_chart" | "garment_actual" | "garment_flat",
  "detectedUnit": "cm" | "in",
  "entries": [
    {
      "sizeLabel": string,
      "chestCm": number | null,
      "waistCm": number | null,
      "hipCm": number | null,
      "shoulderWidthCm": number | null,
      "garmentLengthCm": number | null,
      "sleeveLengthCm": number | null,
      "inseamCm": number | null
    }
  ],
  "missingDimensions": string[],
  "qualityWarnings": string[]
}
CRITICAL RULES:
1. NEVER invent or estimate missing numbers. Use null for any missing dimension.
2. Convert inches to cm (multiply by 2.54) in the numeric fields.
3. Flag unusual jumps, flat-vs-circumference ambiguity, or missing category dimensions in qualityWarnings.`;

  const userPrompt = `Brand: ${input.brandName}
Product: ${input.productName}
Category: ${input.category}
Fabric: ${input.fabricComposition || "Not specified"}
Stretch: ${input.stretchLevel || "None"}
Hint Type: ${input.hintMeasurementType || "Auto-detect"}

Raw Size Chart:
${input.rawChartText}`;

  return runStructuredAI<SizeChartAnalysisResult>({
    analysisType: "size_chart_extraction",
    systemPrompt,
    userPrompt,
    validate: (raw) => validateAIExtraction(raw, input),
    fallback: () => deterministicParseSizeChart(input),
  });
}
