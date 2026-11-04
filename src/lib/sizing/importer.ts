import {
  FitType,
  StretchLevel,
  MeasurementType,
  VerificationStatus,
  DataSourceType,
} from "@/types";
import {
  FIT_TYPES,
  STRETCH_LEVELS,
  MEASUREMENT_TYPES,
  DATA_SOURCE_TYPES,
} from "./constants";

export interface ImportedProductRow {
  brandSlug: string;
  categorySlug: string;
  productName: string;
  productCode?: string;
  genderCategory?: "menswear" | "womenswear" | "unisex";
  fitType?: FitType;
  stretchLevel?: StretchLevel;
  productUrl?: string;
  productDescription?: string;
  sizeLabel: string;
  sizeSystem?: string;
  measurementType: MeasurementType;
  chestCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
  shoulderWidthCm?: number | null;
  garmentLengthCm?: number | null;
  sleeveLengthCm?: number | null;
  inseamCm?: number | null;
  thighCm?: number | null;
  riseCm?: number | null;
  neckCm?: number | null;
  sourceName: string;
  sourceUrl?: string;
  sourceType: DataSourceType;
  verificationStatus: VerificationStatus;
}

export interface ImportValidationIssue {
  row: number;
  field: string;
  message: string;
  rawValue?: string;
}

export interface ImportValidationResult {
  isValid: boolean;
  totalRows: number;
  validRows: ImportedProductRow[];
  errors: ImportValidationIssue[];
  warnings: ImportValidationIssue[];
}

/**
 * Validates a single parsed row against physical bounds and enum constraints
 */
export function validateImportRow(
  raw: Record<string, string>,
  rowIndex: number
): { row: ImportedProductRow | null; errors: ImportValidationIssue[]; warnings: ImportValidationIssue[] } {
  const errors: ImportValidationIssue[] = [];
  const warnings: ImportValidationIssue[] = [];

  const brandSlug = raw.brand_slug?.trim().toLowerCase();
  const categorySlug = raw.category_slug?.trim().toLowerCase();
  const productName = raw.product_name?.trim();
  const sizeLabel = raw.size_label?.trim();
  const measurementTypeRaw = raw.measurement_type?.trim() as MeasurementType;

  if (!brandSlug) {
    errors.push({ row: rowIndex, field: "brand_slug", message: "Missing required brand_slug." });
  }

  if (!categorySlug) {
    errors.push({ row: rowIndex, field: "category_slug", message: "Missing required category_slug." });
  }

  if (!productName) {
    errors.push({ row: rowIndex, field: "product_name", message: "Missing required product_name." });
  }

  if (!sizeLabel) {
    errors.push({ row: rowIndex, field: "size_label", message: "Missing required size_label." });
  }

  const measurementType = MEASUREMENT_TYPES.includes(measurementTypeRaw)
    ? measurementTypeRaw
    : "garment_circumference";

  if (raw.measurement_type && !MEASUREMENT_TYPES.includes(measurementTypeRaw)) {
    warnings.push({
      row: rowIndex,
      field: "measurement_type",
      message: `Unknown measurement_type '${raw.measurement_type}'. Defaulting to 'garment_circumference'.`,
      rawValue: raw.measurement_type,
    });
  }

  // Helper to parse optional positive numeric metrics
  const parseMetric = (field: string, min = 5, max = 300): number | null => {
    const val = raw[field]?.trim();
    if (!val) return null;
    const num = parseFloat(val);
    if (isNaN(num) || num <= 0) {
      errors.push({
        row: rowIndex,
        field,
        message: `Value must be a positive number in centimeters.`,
        rawValue: val,
      });
      return null;
    }
    if (num < min || num > max) {
      warnings.push({
        row: rowIndex,
        field,
        message: `Unusual dimension ${num} cm outside expected range (${min}–${max} cm).`,
        rawValue: val,
      });
    }
    return num;
  };

  const chestCm = parseMetric("chest_cm", 30, 220);
  const waistCm = parseMetric("waist_cm", 30, 220);
  const hipCm = parseMetric("hip_cm", 30, 240);
  const shoulderWidthCm = parseMetric("shoulder_width_cm", 20, 90);
  const garmentLengthCm = parseMetric("garment_length_cm", 20, 200);
  const sleeveLengthCm = parseMetric("sleeve_length_cm", 15, 120);
  const inseamCm = parseMetric("inseam_cm", 15, 130);
  const thighCm = parseMetric("thigh_cm", 20, 110);
  const riseCm = parseMetric("rise_cm", 15, 60);
  const neckCm = parseMetric("neck_cm", 20, 65);

  // Validate at least one dimension is present
  const hasDimension = [
    chestCm,
    waistCm,
    hipCm,
    shoulderWidthCm,
    garmentLengthCm,
    sleeveLengthCm,
    inseamCm,
    thighCm,
    riseCm,
    neckCm,
  ].some((v) => v !== null);

  if (!hasDimension) {
    errors.push({
      row: rowIndex,
      field: "measurements",
      message: "Row must include at least one valid garment measurement (e.g. chest_cm, waist_cm).",
    });
  }

  // Optional fit types
  let fitType: FitType | undefined = undefined;
  if (raw.fit_type) {
    const formattedFit = (raw.fit_type.charAt(0).toUpperCase() +
      raw.fit_type.slice(1).toLowerCase()) as FitType;
    if (FIT_TYPES.includes(formattedFit)) {
      fitType = formattedFit;
    } else {
      warnings.push({
        row: rowIndex,
        field: "fit_type",
        message: `Unknown fit_type '${raw.fit_type}'. Allowed: ${FIT_TYPES.join(", ")}`,
        rawValue: raw.fit_type,
      });
    }
  }

  // Optional stretch levels
  let stretchLevel: StretchLevel | undefined = undefined;
  if (raw.stretch_level) {
    const formattedStretch = (raw.stretch_level.charAt(0).toUpperCase() +
      raw.stretch_level.slice(1).toLowerCase()) as StretchLevel;
    if (STRETCH_LEVELS.includes(formattedStretch)) {
      stretchLevel = formattedStretch;
    } else {
      warnings.push({
        row: rowIndex,
        field: "stretch_level",
        message: `Unknown stretch_level '${raw.stretch_level}'. Allowed: ${STRETCH_LEVELS.join(", ")}`,
        rawValue: raw.stretch_level,
      });
    }
  }

  // Data Source Provenance
  const sourceName = raw.source_name?.trim() || "Manual Administrator Import";
  const sourceTypeRaw = raw.source_type?.trim() as DataSourceType;
  const sourceType = DATA_SOURCE_TYPES.includes(sourceTypeRaw)
    ? sourceTypeRaw
    : "Official brand size chart";

  const verificationStatusRaw = raw.verification_status?.trim().toLowerCase() as VerificationStatus;
  const verificationStatus: VerificationStatus =
    verificationStatusRaw === "verified" ? "verified" : "unverified";

  if (errors.length > 0) {
    return { row: null, errors, warnings };
  }

  return {
    row: {
      brandSlug,
      categorySlug,
      productName,
      productCode: raw.product_code?.trim() || undefined,
      genderCategory: (["menswear", "womenswear", "unisex"].includes(raw.gender_category?.toLowerCase() || "")
        ? raw.gender_category?.toLowerCase()
        : "unisex") as "menswear" | "womenswear" | "unisex",
      fitType,
      stretchLevel,
      productUrl: raw.product_url?.trim() || undefined,
      productDescription: raw.product_description?.trim() || undefined,
      sizeLabel,
      sizeSystem: raw.size_system?.trim() || "Standard",
      measurementType,
      chestCm,
      waistCm,
      hipCm,
      shoulderWidthCm,
      garmentLengthCm,
      sleeveLengthCm,
      inseamCm,
      thighCm,
      riseCm,
      neckCm,
      sourceName,
      sourceUrl: raw.source_url?.trim() || undefined,
      sourceType,
      verificationStatus,
    },
    errors,
    warnings,
  };
}

/**
 * Parses raw CSV text into structured rows and validates schemas
 */
export function parseAndValidateCSV(csvText: string): ImportValidationResult {
  const lines = csvText.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      isValid: false,
      totalRows: 0,
      validRows: [],
      errors: [{ row: 1, field: "csv", message: "CSV content must contain a header row and at least 1 data row." }],
      warnings: [],
    };
  }

  // Parse header
  const headerCols = lines[0].split(",").map((c) => c.trim().toLowerCase().replace(/['"]/g, ""));
  const allErrors: ImportValidationIssue[] = [];
  const allWarnings: ImportValidationIssue[] = [];
  const validRows: ImportedProductRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rawLine = lines[i];
    // Simple CSV splitter handling quoted cells
    const cells = rawLine.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || rawLine.split(",");
    const rowObj: Record<string, string> = {};

    headerCols.forEach((col, idx) => {
      let cell = cells[idx] || "";
      if (cell.startsWith('"') && cell.endsWith('"')) {
        cell = cell.slice(1, -1).replace(/""/g, '"');
      }
      rowObj[col] = cell.trim();
    });

    const { row, errors, warnings } = validateImportRow(rowObj, i + 1);
    if (errors.length > 0) {
      allErrors.push(...errors);
    } else if (row) {
      validRows.push(row);
    }
    allWarnings.push(...warnings);
  }

  return {
    isValid: allErrors.length === 0 && validRows.length > 0,
    totalRows: lines.length - 1,
    validRows,
    errors: allErrors,
    warnings: allWarnings,
  };
}

/**
 * Parses raw JSON text into structured rows and validates schemas
 */
export function parseAndValidateJSON(jsonText: string): ImportValidationResult {
  try {
    const parsed = JSON.parse(jsonText);
    const rowsArray: Record<string, string>[] = Array.isArray(parsed) ? parsed : [parsed];

    const allErrors: ImportValidationIssue[] = [];
    const allWarnings: ImportValidationIssue[] = [];
    const validRows: ImportedProductRow[] = [];

    rowsArray.forEach((item, idx) => {
      const stringifiedObj: Record<string, string> = {};
      Object.entries(item).forEach(([k, v]) => {
        stringifiedObj[k.toLowerCase()] = v !== null && v !== undefined ? String(v) : "";
      });

      const { row, errors, warnings } = validateImportRow(stringifiedObj, idx + 1);
      if (errors.length > 0) {
        allErrors.push(...errors);
      } else if (row) {
        validRows.push(row);
      }
      allWarnings.push(...warnings);
    });

    return {
      isValid: allErrors.length === 0 && validRows.length > 0,
      totalRows: rowsArray.length,
      validRows,
      errors: allErrors,
      warnings: allWarnings,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Malformed JSON syntax";
    return {
      isValid: false,
      totalRows: 0,
      validRows: [],
      errors: [{ row: 1, field: "json", message: `Failed to parse JSON: ${msg}` }],
      warnings: [],
    };
  }
}

/**
 * Standard CSV Template Sample for Administrators
 */
export const SAMPLE_CSV_TEMPLATE = `brand_slug,category_slug,product_name,product_code,gender_category,fit_type,stretch_level,size_label,size_system,measurement_type,chest_cm,waist_cm,shoulder_width_cm,garment_length_cm,sleeve_length_cm,source_name,source_type,verification_status
zara,t-shirts,Heavyweight Boxy T-Shirt,ZR-TS-0492,menswear,Relaxed,None,S,Alpha,garment_circumference,108,106,50,71,23,Official Zara Tech Pack,Official product specification,verified
zara,t-shirts,Heavyweight Boxy T-Shirt,ZR-TS-0492,menswear,Relaxed,None,M,Alpha,garment_circumference,114,112,52,73,24,Official Zara Tech Pack,Official product specification,verified
zara,t-shirts,Heavyweight Boxy T-Shirt,ZR-TS-0492,menswear,Relaxed,None,L,Alpha,garment_circumference,120,118,54,75,25,Official Zara Tech Pack,Official product specification,verified
uniqlo,shirts,Oxford Slim-Fit Shirt,UQ-OX-4190,menswear,Slim,None,M,Alpha,garment_circumference,106,96,45.5,76,84.5,Uniqlo Sizing Guide,Official brand size chart,verified`;
