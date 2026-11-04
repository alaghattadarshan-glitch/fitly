"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyAdminAccess } from "@/lib/sizing/adminAuth";
import {
  VerificationStatus,
  MeasurementType,
  FitType,
  StretchLevel,
  DataSourceType,
} from "@/types";
import { ImportedProductRow } from "@/lib/sizing/importer";

export interface CreateBrandInput {
  name: string;
  slug: string;
  websiteUrl?: string;
  countryOfOrigin?: string;
  description?: string;
  isActive?: boolean;
}

export interface CreateCategoryInput {
  name: string;
  slug: string;
  parentCategoryId?: string | null;
  description?: string;
}

export interface SizeMeasurementInput {
  sizeLabel: string;
  sizeSystem?: string;
  sortOrder?: number;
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
  measurementNotes?: string;
}

export interface CreateProductInput {
  brandId: string;
  categoryId: string;
  productName: string;
  productSlug?: string;
  productUrl?: string;
  productImageUrl?: string;
  productCode?: string;
  genderCategory?: "menswear" | "womenswear" | "unisex";
  fitType?: FitType;
  fabricComposition?: Record<string, number | string>;
  stretchLevel?: StretchLevel;
  productDescription?: string;
  dataSourceName?: string;
  dataSourceUrl?: string;
  dataSourceType?: DataSourceType;
  verificationStatus?: VerificationStatus;
  isActive?: boolean;
  sizes: SizeMeasurementInput[];
}

/**
 * Server action to create a new brand
 */
export async function createBrandAction(input: CreateBrandInput) {
  const auth = await verifyAdminAccess();
  if (!auth.isAdmin) {
    return { success: false, error: auth.error || "Unauthorized admin action" };
  }

  if (!input.name?.trim() || !input.slug?.trim()) {
    return { success: false, error: "Brand name and slug are required." };
  }

  const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");

  if (auth.isDemo) {
    revalidatePath("/admin/brands");
    revalidatePath("/brands");
    return { success: true, brandId: "demo-created-brand-" + Date.now() };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("brands")
      .insert({
        name: input.name.trim(),
        slug,
        website_url: input.websiteUrl?.trim() || null,
        country_of_origin: input.countryOfOrigin?.trim() || null,
        description: input.description?.trim() || null,
        is_active: input.isActive ?? true,
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "A brand with this slug already exists." };
      }
      return { success: false, error: error.message };
    }

    revalidatePath("/admin/brands");
    revalidatePath("/brands");
    return { success: true, brandId: data.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create brand.";
    return { success: false, error: msg };
  }
}

/**
 * Server action to create a new clothing category
 */
export async function createCategoryAction(input: CreateCategoryInput) {
  const auth = await verifyAdminAccess();
  if (!auth.isAdmin) {
    return { success: false, error: auth.error || "Unauthorized admin action" };
  }

  if (!input.name?.trim() || !input.slug?.trim()) {
    return { success: false, error: "Category name and slug are required." };
  }

  const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");

  if (auth.isDemo) {
    revalidatePath("/admin/categories");
    return { success: true, categoryId: "demo-cat-" + Date.now() };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("clothing_categories")
      .insert({
        name: input.name.trim(),
        slug,
        parent_category_id: input.parentCategoryId || null,
        description: input.description?.trim() || null,
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "A category with this slug already exists." };
      }
      return { success: false, error: error.message };
    }

    revalidatePath("/admin/categories");
    return { success: true, categoryId: data.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create category.";
    return { success: false, error: msg };
  }
}

/**
 * Server action to create a complete product with sizes, measurements, and data source
 */
export async function createProductWithSizesAction(input: CreateProductInput) {
  const auth = await verifyAdminAccess();
  if (!auth.isAdmin) {
    return { success: false, error: auth.error || "Unauthorized admin action" };
  }

  if (!input.productName?.trim()) {
    return { success: false, error: "Product name is required." };
  }

  if (!input.brandId || !input.categoryId) {
    return { success: false, error: "Brand and Category must be selected." };
  }

  if (!input.sizes || input.sizes.length === 0) {
    return { success: false, error: "At least one garment size with measurements is required." };
  }

  const slug =
    input.productSlug?.trim() ||
    input.productName.toLowerCase().replace(/[^a-z0-9-]/g, "-");

  if (auth.isDemo) {
    revalidatePath("/admin/products");
    revalidatePath("/brands");
    return { success: true, productId: "demo-product-" + Date.now() };
  }

  try {
    const supabase = await createClient();

    // 1. Insert Product
    const { data: prodData, error: prodErr } = await supabase
      .from("products")
      .insert({
        brand_id: input.brandId,
        category_id: input.categoryId,
        product_name: input.productName.trim(),
        product_slug: slug,
        product_url: input.productUrl?.trim() || null,
        product_image_url: input.productImageUrl?.trim() || null,
        product_code: input.productCode?.trim() || null,
        gender_category: input.genderCategory || "unisex",
        fit_type: input.fitType || "Regular",
        fabric_composition: input.fabricComposition || {},
        stretch_level: input.stretchLevel || "None",
        product_description: input.productDescription?.trim() || null,
        data_source: input.dataSourceName?.trim() || "Manual Administrator Entry",
        verification_status: input.verificationStatus || "unverified",
        is_active: input.isActive ?? true,
      })
      .select("id")
      .single();

    if (prodErr || !prodData) {
      return { success: false, error: prodErr?.message || "Failed to create product." };
    }

    const productId = prodData.id;

    // 2. Insert Data Source if provided
    if (input.dataSourceName?.trim()) {
      await supabase.from("sizing_data_sources").insert({
        product_id: productId,
        source_name: input.dataSourceName.trim(),
        source_url: input.dataSourceUrl?.trim() || null,
        source_type: input.dataSourceType || "Official brand size chart",
        verification_status: input.verificationStatus || "unverified",
        notes: `Collected during administrative product setup.`,
        last_verified_at: input.verificationStatus === "verified" ? new Date().toISOString() : null,
      });
    }

    // 3. Insert Sizes and Measurements
    for (let i = 0; i < input.sizes.length; i++) {
      const sz = input.sizes[i];
      const { data: sizeData, error: sizeErr } = await supabase
        .from("garment_sizes")
        .insert({
          product_id: productId,
          size_label: sz.sizeLabel.trim(),
          size_system: sz.sizeSystem || "Standard",
          sort_order: sz.sortOrder ?? i + 1,
          is_available: true,
        })
        .select("id")
        .single();

      if (sizeErr || !sizeData) {
        continue;
      }

      await supabase.from("garment_measurements").insert({
        garment_size_id: sizeData.id,
        chest_cm: sz.chestCm || null,
        waist_cm: sz.waistCm || null,
        hip_cm: sz.hipCm || null,
        shoulder_width_cm: sz.shoulderWidthCm || null,
        garment_length_cm: sz.garmentLengthCm || null,
        sleeve_length_cm: sz.sleeveLengthCm || null,
        inseam_cm: sz.inseamCm || null,
        thigh_cm: sz.thighCm || null,
        rise_cm: sz.riseCm || null,
        neck_cm: sz.neckCm || null,
        measurement_type: sz.measurementType || "garment_circumference",
        measurement_notes: sz.measurementNotes?.trim() || null,
      });
    }

    revalidatePath("/admin/products");
    revalidatePath("/admin/data-sources");
    revalidatePath("/brands");
    return { success: true, productId };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to insert product specifications.";
    return { success: false, error: msg };
  }
}

/**
 * Server action to update verification status on a product
 */
export async function updateProductVerificationAction(
  productId: string,
  status: VerificationStatus,
  notes?: string
) {
  const auth = await verifyAdminAccess();
  if (!auth.isAdmin) {
    return { success: false, error: auth.error || "Unauthorized admin action" };
  }

  if (auth.isDemo) {
    revalidatePath("/admin/products");
    revalidatePath("/brands");
    return { success: true };
  }

  try {
    const supabase = await createClient();

    const { error: prodErr } = await supabase
      .from("products")
      .update({
        verification_status: status,
      })
      .eq("id", productId);

    if (prodErr) {
      return { success: false, error: prodErr.message };
    }

    // Also update attached data sources
    await supabase
      .from("sizing_data_sources")
      .update({
        verification_status: status,
        last_verified_at: status === "verified" ? new Date().toISOString() : null,
        notes: notes?.trim() || undefined,
      })
      .eq("product_id", productId);

    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${productId}`);
    revalidatePath("/admin/data-sources");
    revalidatePath("/brands");
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update verification status.";
    return { success: false, error: msg };
  }
}

/**
 * Server action to batch-import verified rows parsed from CSV or JSON
 */
export async function importBatchGarmentsAction(rows: ImportedProductRow[]) {
  const auth = await verifyAdminAccess();
  if (!auth.isAdmin) {
    return { success: false, error: auth.error || "Unauthorized admin action" };
  }

  if (!rows || rows.length === 0) {
    return { success: false, error: "No rows provided for import." };
  }

  if (auth.isDemo) {
    revalidatePath("/admin/products");
    revalidatePath("/brands");
    return { success: true, importedCount: rows.length };
  }

  try {
    const supabase = await createClient();

    // Fetch existing brands & categories map
    const { data: brands } = await supabase.from("brands").select("id, slug");
    const { data: categories } = await supabase.from("clothing_categories").select("id, slug");

    const brandMap = new Map((brands || []).map((b) => [b.slug.toLowerCase(), b.id]));
    const categoryMap = new Map((categories || []).map((c) => [c.slug.toLowerCase(), c.id]));

    let importedCount = 0;

    // Group rows by product (brand + category + productName)
    const productGroups = new Map<string, ImportedProductRow[]>();
    for (const r of rows) {
      const groupKey = `${r.brandSlug}:::${r.categorySlug}:::${r.productName}`;
      if (!productGroups.has(groupKey)) {
        productGroups.set(groupKey, []);
      }
      productGroups.get(groupKey)!.push(r);
    }

    for (const [, groupRows] of productGroups) {
      const first = groupRows[0];
      const brandId = brandMap.get(first.brandSlug.toLowerCase());
      const categoryId = categoryMap.get(first.categorySlug.toLowerCase());

      if (!brandId || !categoryId) {
        continue; // Skip unrecognized brand or category
      }

      const slug = first.productName.toLowerCase().replace(/[^a-z0-9-]/g, "-");

      const { data: prodData, error: prodErr } = await supabase
        .from("products")
        .insert({
          brand_id: brandId,
          category_id: categoryId,
          product_name: first.productName,
          product_slug: slug,
          product_code: first.productCode || null,
          product_url: first.productUrl || null,
          gender_category: first.genderCategory || "unisex",
          fit_type: first.fitType || "Regular",
          stretch_level: first.stretchLevel || "None",
          fabric_composition: {},
          product_description: first.productDescription || null,
          data_source: first.sourceName,
          verification_status: first.verificationStatus,
          is_active: true,
        })
        .select("id")
        .single();

      if (prodErr || !prodData) continue;
      const productId = prodData.id;

      // Attach data source
      await supabase.from("sizing_data_sources").insert({
        product_id: productId,
        source_name: first.sourceName,
        source_url: first.sourceUrl || null,
        source_type: first.sourceType,
        verification_status: first.verificationStatus,
        last_verified_at: first.verificationStatus === "verified" ? new Date().toISOString() : null,
        notes: "Imported via batch specification ingestion.",
      });

      // Insert all sizes & measurements for this product
      for (let i = 0; i < groupRows.length; i++) {
        const item = groupRows[i];
        const { data: szData, error: szErr } = await supabase
          .from("garment_sizes")
          .insert({
            product_id: productId,
            size_label: item.sizeLabel,
            size_system: item.sizeSystem || "Standard",
            sort_order: i + 1,
            is_available: true,
          })
          .select("id")
          .single();

        if (szErr || !szData) continue;

        await supabase.from("garment_measurements").insert({
          garment_size_id: szData.id,
          chest_cm: item.chestCm || null,
          waist_cm: item.waistCm || null,
          hip_cm: item.hipCm || null,
          shoulder_width_cm: item.shoulderWidthCm || null,
          garment_length_cm: item.garmentLengthCm || null,
          sleeve_length_cm: item.sleeveLengthCm || null,
          inseam_cm: item.inseamCm || null,
          thigh_cm: item.thighCm || null,
          rise_cm: item.riseCm || null,
          neck_cm: item.neckCm || null,
          measurement_type: item.measurementType,
        });

        importedCount++;
      }
    }

    revalidatePath("/admin/products");
    revalidatePath("/admin/data-sources");
    revalidatePath("/brands");
    return { success: true, importedCount };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Batch import encountered an error.";
    return { success: false, error: msg };
  }
}
