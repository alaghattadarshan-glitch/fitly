"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Brand,
  ClothingCategory,
  FitType,
  StretchLevel,
  DataSourceType,
  VerificationStatus,
} from "@/types";
import {
  FIT_TYPES,
  STRETCH_LEVELS,
  MEASUREMENT_TYPES,
  DATA_SOURCE_TYPES,
  CATEGORY_MEASUREMENT_RULES,
  MEASUREMENT_FIELD_LABELS,
} from "@/lib/sizing/constants";
import {
  createProductWithSizesAction,
  importBatchGarmentsAction,
  SizeMeasurementInput,
} from "@/app/actions/brandActions";
import {
  parseAndValidateCSV,
  parseAndValidateJSON,
  SAMPLE_CSV_TEMPLATE,
  ImportedProductRow,
  ImportValidationIssue,
} from "@/lib/sizing/importer";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Upload,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";

interface AdminProductEntryViewProps {
  brands: Brand[];
  categories: ClothingCategory[];
  defaultTab?: "manual" | "import";
}

interface EditableSizeRow extends SizeMeasurementInput {
  tempId: string;
}

export function AdminProductEntryView({
  brands,
  categories,
  defaultTab = "manual",
}: AdminProductEntryViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"manual" | "import">(defaultTab);

  // 1. Manual Form State
  const [selectedBrandId, setSelectedBrandId] = useState<string>(brands[0]?.id || "");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(categories[0]?.id || "");
  const [productName, setProductName] = useState("");
  const [productCode, setProductCode] = useState("");
  const [productUrl, setProductUrl] = useState("");
  const [genderCategory, setGenderCategory] = useState<"menswear" | "womenswear" | "unisex">("unisex");
  const [fitType, setFitType] = useState<FitType>("Regular");
  const [stretchLevel, setStretchLevel] = useState<StretchLevel>("None");
  const [fabricText, setFabricText] = useState("Cotton: 100%");
  const [productDescription, setProductDescription] = useState("");

  // Source Provenance
  const [dataSourceName, setDataSourceName] = useState("Official Brand Size Chart");
  const [dataSourceUrl, setDataSourceUrl] = useState("");
  const [dataSourceType, setDataSourceType] = useState<DataSourceType>("Official brand size chart");
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>("unverified");

  // Dynamic Category Schema
  const selectedCategory = useMemo(() => {
    return categories.find((c) => c.id === selectedCategoryId) || categories[0];
  }, [categories, selectedCategoryId]);

  const categoryRule = useMemo(() => {
    if (!selectedCategory) return null;
    return CATEGORY_MEASUREMENT_RULES[selectedCategory.slug] || null;
  }, [selectedCategory]);

  // Sizes Matrix (Values start blank)
  const [sizeRows, setSizeRows] = useState<EditableSizeRow[]>([
    {
      tempId: "row-1",
      sizeLabel: "S",
      sizeSystem: "Alpha",
      measurementType: "garment_circumference",
      chestCm: null,
      waistCm: null,
      hipCm: null,
      shoulderWidthCm: null,
      garmentLengthCm: null,
      sleeveLengthCm: null,
      inseamCm: null,
      thighCm: null,
      riseCm: null,
      neckCm: null,
    },
    {
      tempId: "row-2",
      sizeLabel: "M",
      sizeSystem: "Alpha",
      measurementType: "garment_circumference",
      chestCm: null,
      waistCm: null,
      hipCm: null,
      shoulderWidthCm: null,
      garmentLengthCm: null,
      sleeveLengthCm: null,
      inseamCm: null,
      thighCm: null,
      riseCm: null,
      neckCm: null,
    },
    {
      tempId: "row-3",
      sizeLabel: "L",
      sizeSystem: "Alpha",
      measurementType: "garment_circumference",
      chestCm: null,
      waistCm: null,
      hipCm: null,
      shoulderWidthCm: null,
      garmentLengthCm: null,
      sleeveLengthCm: null,
      inseamCm: null,
      thighCm: null,
      riseCm: null,
      neckCm: null,
    },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  // 2. Import Tab State
  const [importFormat, setImportFormat] = useState<"csv" | "json">("csv");
  const [importPayload, setImportPayload] = useState(SAMPLE_CSV_TEMPLATE);
  const [validationErrors, setValidationErrors] = useState<ImportValidationIssue[]>([]);
  const [validationWarnings, setValidationWarnings] = useState<ImportValidationIssue[]>([]);
  const [validatedRows, setValidatedRows] = useState<ImportedProductRow[]>([]);
  const [isImportValidated, setIsImportValidated] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // Size Row Operations
  const handleAddRow = () => {
    setSizeRows((prev) => [
      ...prev,
      {
        tempId: "row-" + Date.now(),
        sizeLabel: "",
        sizeSystem: "Alpha",
        measurementType: "garment_circumference",
        chestCm: null,
        waistCm: null,
        hipCm: null,
        shoulderWidthCm: null,
        garmentLengthCm: null,
        sleeveLengthCm: null,
        inseamCm: null,
        thighCm: null,
        riseCm: null,
        neckCm: null,
      },
    ]);
  };

  const handleRemoveRow = (tempId: string) => {
    setSizeRows((prev) => prev.filter((r) => r.tempId !== tempId));
  };

  const handleLoadAlphaPreset = () => {
    const labels = ["XS", "S", "M", "L", "XL", "XXL"];
    setSizeRows(
      labels.map((lbl, idx) => ({
        tempId: `preset-alpha-${idx}`,
        sizeLabel: lbl,
        sizeSystem: "Alpha",
        measurementType: "garment_circumference",
        chestCm: null,
        waistCm: null,
        hipCm: null,
        shoulderWidthCm: null,
        garmentLengthCm: null,
        sleeveLengthCm: null,
        inseamCm: null,
        thighCm: null,
        riseCm: null,
        neckCm: null,
      }))
    );
  };

  const handleLoadWaistPreset = () => {
    const labels = ["28", "30", "32", "34", "36", "38"];
    setSizeRows(
      labels.map((lbl, idx) => ({
        tempId: `preset-waist-${idx}`,
        sizeLabel: lbl,
        sizeSystem: "Waist (Inches)",
        measurementType: "garment_circumference",
        chestCm: null,
        waistCm: null,
        hipCm: null,
        shoulderWidthCm: null,
        garmentLengthCm: null,
        sleeveLengthCm: null,
        inseamCm: null,
        thighCm: null,
        riseCm: null,
        neckCm: null,
      }))
    );
  };

  const handleSizeFieldChange = (
    tempId: string,
    field: keyof SizeMeasurementInput,
    rawVal: string
  ) => {
    setSizeRows((prev) =>
      prev.map((r) => {
        if (r.tempId !== tempId) return r;
        if (field === "sizeLabel" || field === "sizeSystem" || field === "measurementType") {
          return { ...r, [field]: rawVal };
        }
        const parsed = parseFloat(rawVal);
        return {
          ...r,
          [field]: !isNaN(parsed) && parsed > 0 ? parsed : null,
        };
      })
    );
  };

  // Submit Manual Form
  const handleSubmitManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);

    if (!productName.trim()) {
      setManualError("Please enter a product name.");
      return;
    }

    if (sizeRows.length === 0) {
      setManualError("Please add at least one garment size.");
      return;
    }

    // Validate that sizes have labels and at least one measurement entered
    for (const r of sizeRows) {
      if (!r.sizeLabel.trim()) {
        setManualError("Every size row must have a size label (e.g. S, M, 32).");
        return;
      }
      const hasMetric = [
        r.chestCm,
        r.waistCm,
        r.hipCm,
        r.shoulderWidthCm,
        r.garmentLengthCm,
        r.sleeveLengthCm,
        r.inseamCm,
        r.thighCm,
        r.riseCm,
        r.neckCm,
      ].some((v) => v !== null && v !== undefined);

      if (!hasMetric) {
        setManualError(`Size ${r.sizeLabel} requires at least one measurement value.`);
        return;
      }
    }

    setIsSubmitting(true);

    const res = await createProductWithSizesAction({
      brandId: selectedBrandId,
      categoryId: selectedCategoryId,
      productName,
      productCode: productCode || undefined,
      productUrl: productUrl || undefined,
      genderCategory,
      fitType,
      stretchLevel,
      productDescription,
      dataSourceName,
      dataSourceUrl,
      dataSourceType,
      verificationStatus,
      sizes: sizeRows,
    });

    if (res.success) {
      router.push("/admin/products");
    } else {
      setManualError(res.error || "Failed to persist garment measurements.");
      setIsSubmitting(false);
    }
  };

  // Validate CSV / JSON
  const handleValidateImport = () => {
    setImportMessage(null);
    if (importFormat === "csv") {
      const res = parseAndValidateCSV(importPayload);
      setValidationErrors(res.errors);
      setValidationWarnings(res.warnings);
      setValidatedRows(res.validRows);
      setIsImportValidated(res.isValid);
    } else {
      const res = parseAndValidateJSON(importPayload);
      setValidationErrors(res.errors);
      setValidationWarnings(res.warnings);
      setValidatedRows(res.validRows);
      setIsImportValidated(res.isValid);
    }
  };

  // Submit Batch Import
  const handleExecuteImport = async () => {
    if (!isImportValidated || validatedRows.length === 0) return;
    setIsImporting(true);
    setImportMessage(null);

    const res = await importBatchGarmentsAction(validatedRows);
    if (res.success) {
      setImportMessage(`Successfully imported ${res.importedCount} garment specifications.`);
      setTimeout(() => {
        router.push("/admin/products");
      }, 1200);
    } else {
      setImportMessage(`Import error: ${res.error}`);
      setIsImporting(false);
    }
  };

  const copyTemplate = () => {
    navigator.clipboard.writeText(SAMPLE_CSV_TEMPLATE);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E4DC]">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C574F] hover:text-[#141413] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products</span>
          </Link>
          <h1 className="text-2xl font-serif font-bold text-[#141413]">
            Garment Measurement Entry Interface
          </h1>
        </div>

        {/* Mode Tabs */}
        <div className="inline-flex rounded-full bg-white border border-[#E8E4DC] p-1 text-xs font-medium shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("manual")}
            className={`px-4 py-1.5 rounded-full transition-colors cursor-pointer ${
              activeTab === "manual"
                ? "bg-[#141413] text-white font-semibold shadow-xs"
                : "text-[#78716C] hover:text-[#141413]"
            }`}
          >
            Manual Specification Matrix
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("import")}
            className={`px-4 py-1.5 rounded-full transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "import"
                ? "bg-[#141413] text-white font-semibold shadow-xs"
                : "text-[#78716C] hover:text-[#141413]"
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Batch Ingestion</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: MANUAL MEASUREMENT MATRIX                                     */}
      {/* ==================================================================== */}
      {activeTab === "manual" && (
        <form onSubmit={handleSubmitManual} className="space-y-8">
          {/* Step 1: Brand & Category Selection */}
          <div className="bg-white border border-[#E8E4DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="border-b border-[#F0ECE1] pb-3">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#967046] block">
                Step 1 of 3
              </span>
              <h2 className="text-lg font-serif font-bold text-[#141413]">
                Garment Classification &amp; Identity
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Fashion Brand <span className="text-[#A04030]">*</span>
                </label>
                <select
                  value={selectedBrandId}
                  onChange={(e) => setSelectedBrandId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.countryOfOrigin || "Global"})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Garment Category <span className="text-[#A04030]">*</span>
                </label>
                <select
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Product Name <span className="text-[#A04030]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Heavyweight Regular Fit T-Shirt"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Product Code / SKU
                </label>
                <input
                  type="text"
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value)}
                  placeholder="e.g. ZR-TS-0492"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white font-mono text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Official Product URL
                </label>
                <input
                  type="url"
                  value={productUrl}
                  onChange={(e) => setProductUrl(e.target.value)}
                  placeholder="https://www.brand.com/item/123"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Gender Category
                </label>
                <select
                  value={genderCategory}
                  onChange={(e) =>
                    setGenderCategory(e.target.value as "menswear" | "womenswear" | "unisex")
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                >
                  <option value="menswear">Menswear</option>
                  <option value="womenswear">Womenswear</option>
                  <option value="unisex">Unisex / Athleisure</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Fit Type
                </label>
                <select
                  value={fitType}
                  onChange={(e) => setFitType(e.target.value as FitType)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                >
                  {FIT_TYPES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Textile Stretch Level
                </label>
                <select
                  value={stretchLevel}
                  onChange={(e) => setStretchLevel(e.target.value as StretchLevel)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                >
                  {STRETCH_LEVELS.map((s) => (
                    <option key={s} value={s}>
                      {s} Stretch
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Fabric Composition
                </label>
                <input
                  type="text"
                  value={fabricText}
                  onChange={(e) => setFabricText(e.target.value)}
                  placeholder="e.g. Cotton 100% or Elastane 2%"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#141413]">
                Garment Description &amp; Cut Notes
              </label>
              <textarea
                rows={2}
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                placeholder="Specific drape notes, dropped armholes, tapering, or seam construction..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413] resize-none"
              />
            </div>
          </div>

          {/* Step 2: Multi-Size Bulk Garment Measurements Matrix */}
          <div className="bg-white border border-[#E8E4DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F0ECE1] pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#967046] block">
                  Step 2 of 3
                </span>
                <h2 className="text-lg font-serif font-bold text-[#141413]">
                  Actual Garment Measurements Matrix
                </h2>
                <p className="text-xs text-[#78716C] mt-0.5">
                  Enter verified specifications in centimeters (cm). Dynamic columns match{" "}
                  <strong>{selectedCategory?.name}</strong> requirements.
                </p>
              </div>

              {/* Preset Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadAlphaPreset}
                  className="px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-[11px] font-semibold text-[#5C574F] hover:bg-[#F2EFE9] transition-colors cursor-pointer"
                >
                  Alpha Preset (XS–XXL)
                </button>
                <button
                  type="button"
                  onClick={handleLoadWaistPreset}
                  className="px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-[11px] font-semibold text-[#5C574F] hover:bg-[#F2EFE9] transition-colors cursor-pointer"
                >
                  Waist Preset (28–38)
                </button>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="px-3.5 py-1 rounded-full bg-[#141413] text-white text-[11px] font-semibold hover:bg-[#2A2926] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Size</span>
                </button>
              </div>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto border border-[#E8E4DC] rounded-2xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[#78716C] text-[11px]">
                    <th className="py-2.5 px-3 font-semibold min-w-[70px]">Size</th>
                    <th className="py-2.5 px-3 font-semibold min-w-[140px]">Measurement Type</th>
                    {/* Primary Columns based on category */}
                    {categoryRule?.primaryFields.map((field) => (
                      <th
                        key={field}
                        className="py-2.5 px-3 font-bold text-[#2E7D32] min-w-[90px] bg-[#E8F5E9]/30"
                      >
                        {MEASUREMENT_FIELD_LABELS[field]} (cm) *
                      </th>
                    ))}
                    {/* Secondary Columns */}
                    {categoryRule?.secondaryFields.map((field) => (
                      <th
                        key={field}
                        className="py-2.5 px-3 font-semibold text-[#78716C] min-w-[90px]"
                      >
                        {MEASUREMENT_FIELD_LABELS[field]} (cm)
                      </th>
                    ))}
                    <th className="py-2.5 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE1] bg-white font-mono">
                  {sizeRows.map((row) => (
                    <tr key={row.tempId} className="hover:bg-[#FAF8F5]/40 transition-colors">
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          required
                          value={row.sizeLabel}
                          onChange={(e) =>
                            handleSizeFieldChange(row.tempId, "sizeLabel", e.target.value)
                          }
                          placeholder="e.g. M"
                          className="w-16 px-2 py-1 text-center font-bold text-[#141413] rounded-lg border border-[#DDD6C8] bg-white focus:outline-hidden focus:border-[#141413]"
                        />
                      </td>

                      <td className="py-2 px-3">
                        <select
                          value={row.measurementType}
                          onChange={(e) =>
                            handleSizeFieldChange(row.tempId, "measurementType", e.target.value)
                          }
                          className="w-full px-2 py-1 text-[11px] font-sans rounded-lg border border-[#DDD6C8] bg-white focus:outline-hidden focus:border-[#141413]"
                        >
                          {MEASUREMENT_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t === "garment_circumference"
                                ? "Garment Circumference"
                                : t === "garment_flat_width"
                                ? "Garment Flat Width"
                                : t === "body_measurements"
                                ? "Body Dimension"
                                : "Recommended Range"}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Primary Fields Inputs */}
                      {categoryRule?.primaryFields.map((field) => {
                        const camelKey =
                          field === "shoulder_width_cm"
                            ? "shoulderWidthCm"
                            : field === "garment_length_cm"
                            ? "garmentLengthCm"
                            : field === "sleeve_length_cm"
                            ? "sleeveLengthCm"
                            : field === "chest_cm"
                            ? "chestCm"
                            : field === "waist_cm"
                            ? "waistCm"
                            : field === "hip_cm"
                            ? "hipCm"
                            : field === "inseam_cm"
                            ? "inseamCm"
                            : field === "thigh_cm"
                            ? "thighCm"
                            : field === "rise_cm"
                            ? "riseCm"
                            : ("neckCm" as keyof SizeMeasurementInput);

                        const currentVal = (row as unknown as Record<string, number | null | undefined>)[camelKey];

                        return (
                          <td key={field} className="py-2 px-3 bg-[#E8F5E9]/10">
                            <input
                              type="number"
                              step="0.1"
                              value={currentVal !== null && currentVal !== undefined ? currentVal : ""}
                              onChange={(e) =>
                                handleSizeFieldChange(row.tempId, camelKey, e.target.value)
                              }
                              placeholder="—"
                              className="w-20 px-2 py-1 text-right font-mono font-bold text-[#141413] rounded-lg border border-[#DDD6C8] bg-white focus:outline-hidden focus:border-[#141413]"
                            />
                          </td>
                        );
                      })}

                      {/* Secondary Fields Inputs */}
                      {categoryRule?.secondaryFields.map((field) => {
                        const camelKey =
                          field === "shoulder_width_cm"
                            ? "shoulderWidthCm"
                            : field === "garment_length_cm"
                            ? "garmentLengthCm"
                            : field === "sleeve_length_cm"
                            ? "sleeveLengthCm"
                            : field === "chest_cm"
                            ? "chestCm"
                            : field === "waist_cm"
                            ? "waistCm"
                            : field === "hip_cm"
                            ? "hipCm"
                            : field === "inseam_cm"
                            ? "inseamCm"
                            : field === "thigh_cm"
                            ? "thighCm"
                            : field === "rise_cm"
                            ? "riseCm"
                            : ("neckCm" as keyof SizeMeasurementInput);

                        const currentVal = (row as unknown as Record<string, number | null | undefined>)[camelKey];

                        return (
                          <td key={field} className="py-2 px-3">
                            <input
                              type="number"
                              step="0.1"
                              value={currentVal !== null && currentVal !== undefined ? currentVal : ""}
                              onChange={(e) =>
                                handleSizeFieldChange(row.tempId, camelKey, e.target.value)
                              }
                              placeholder="—"
                              className="w-20 px-2 py-1 text-right font-mono text-[#5C574F] rounded-lg border border-[#DDD6C8] bg-white focus:outline-hidden focus:border-[#141413]"
                            />
                          </td>
                        );
                      })}

                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.tempId)}
                          disabled={sizeRows.length <= 1}
                          className="text-[#8A857B] hover:text-[#A04030] disabled:opacity-30 cursor-pointer p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Step 3: Provenance & Verification Governance */}
          <div className="bg-white border border-[#E8E4DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="border-b border-[#F0ECE1] pb-3">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#967046] block">
                Step 3 of 3
              </span>
              <h2 className="text-lg font-serif font-bold text-[#141413]">
                Provenance Source &amp; Verification Status
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Source Name <span className="text-[#A04030]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={dataSourceName}
                  onChange={(e) => setDataSourceName(e.target.value)}
                  placeholder="e.g. Brand Tech Pack Sheet"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Source Document URL
                </label>
                <input
                  type="url"
                  value={dataSourceUrl}
                  onChange={(e) => setDataSourceUrl(e.target.value)}
                  placeholder="https://brand.com/size-guide"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Source Type
                </label>
                <select
                  value={dataSourceType}
                  onChange={(e) => setDataSourceType(e.target.value as DataSourceType)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                >
                  {DATA_SOURCE_TYPES.map((dst) => (
                    <option key={dst} value={dst}>
                      {dst}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#141413]">
                  Initial Verification Status
                </label>
                <select
                  value={verificationStatus}
                  onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                >
                  <option value="unverified">Unverified (Preview Only)</option>
                  <option value="pending_review">Pending Review</option>
                  <option value="verified">Verified (Production Ready)</option>
                </select>
              </div>
            </div>

            {manualError && (
              <div className="p-4 bg-[#FAF0EE] border border-[#F5D8D4] rounded-xl text-xs text-[#A04030] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{manualError}</span>
              </div>
            )}

            <div className="pt-4 border-t border-[#F0ECE1] flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-[#78716C]">
                <ShieldCheck className="w-4 h-4 text-[#967046]" />
                <span>Only verified records are utilized in sizing recommendation algorithms.</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-8 py-3 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] disabled:opacity-50 transition-all shadow-md cursor-pointer"
              >
                {isSubmitting ? "Persisting Specifications..." : "Save Garment Specifications"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: BATCH CSV & JSON INGESTION                                    */}
      {/* ==================================================================== */}
      {activeTab === "import" && (
        <div className="bg-white border border-[#E8E4DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F0ECE1] pb-3">
            <div>
              <h2 className="text-lg font-serif font-bold text-[#141413]">
                Batch Product Data Ingestion
              </h2>
              <p className="text-xs text-[#78716C] mt-0.5">
                Bulk ingest structured garment specifications with automated schema validation.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setImportFormat("csv")}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  importFormat === "csv"
                    ? "bg-[#141413] text-white"
                    : "bg-[#FAF8F5] text-[#5C574F] border border-[#E8E4DC]"
                }`}
              >
                CSV Format
              </button>
              <button
                type="button"
                onClick={() => setImportFormat("json")}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  importFormat === "json"
                    ? "bg-[#141413] text-white"
                    : "bg-[#FAF8F5] text-[#5C574F] border border-[#E8E4DC]"
                }`}
              >
                JSON Format
              </button>
              <button
                type="button"
                onClick={copyTemplate}
                className="px-3 py-1 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-[#FAF8F5] flex items-center gap-1 cursor-pointer"
              >
                {isCopied ? <Check className="w-3 h-3 text-[#2E7D32]" /> : <Copy className="w-3 h-3" />}
                <span>{isCopied ? "Copied" : "Copy Template"}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#141413] flex items-center justify-between">
              <span>Paste {importFormat.toUpperCase()} Data Payload</span>
              <span className="font-mono text-[10px] text-[#78716C]">
                Columns: brand_slug, category_slug, product_name, size_label, chest_cm, etc.
              </span>
            </label>
            <textarea
              rows={12}
              value={importPayload}
              onChange={(e) => {
                setImportPayload(e.target.value);
                setIsImportValidated(false);
              }}
              className="w-full p-4 rounded-2xl border border-[#DDD6C8] bg-[#FAF8F5] font-mono text-xs text-[#141413] focus:outline-hidden focus:border-[#141413] resize-y"
            />
          </div>

          {/* Validation Warnings */}
          {validationWarnings.length > 0 && (
            <div className="p-4 bg-[#FFF8E1] border border-[#FFE082] rounded-2xl text-xs space-y-2 text-[#B78103]">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="w-4 h-4" />
                <span>Validation notices ({validationWarnings.length}):</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[11px]">
                {validationWarnings.slice(0, 3).map((w, i) => (
                  <li key={i}>
                    Row {w.row} ({w.field}): {w.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {validationErrors.length > 0 && (
            <div className="p-4 bg-[#FAF0EE] border border-[#F5D8D4] rounded-2xl text-xs space-y-2 text-[#A04030]">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="w-4 h-4" />
                <span>Found {validationErrors.length} validation errors:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[11px]">
                {validationErrors.slice(0, 5).map((err, i) => (
                  <li key={i}>
                    Row {err.row} ({err.field}): {err.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isImportValidated && (
            <div className="p-4 bg-[#E8F5E9] border border-[#C8E6C9] rounded-2xl text-xs flex items-center gap-2 text-[#2E7D32]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Schema Validated: {validatedRows.length} garment rows ready for ingestion.
              </span>
            </div>
          )}

          {importMessage && (
            <div className="p-4 bg-[#FAF8F5] border border-[#E8E4DC] rounded-2xl text-xs text-[#141413]">
              {importMessage}
            </div>
          )}

          <div className="pt-4 border-t border-[#F0ECE1] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleValidateImport}
              className="px-6 py-2.5 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#141413] hover:bg-[#FAF8F5] cursor-pointer"
            >
              Validate Schema
            </button>
            <button
              type="button"
              disabled={!isImportValidated || isImporting}
              onClick={handleExecuteImport}
              className="px-8 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] disabled:opacity-50 transition-all cursor-pointer"
            >
              {isImporting ? "Ingesting..." : "Import Validated Records"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
