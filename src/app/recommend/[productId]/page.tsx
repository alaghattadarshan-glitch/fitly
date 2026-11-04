import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DEMO_PRODUCTS, SEED_BRANDS } from "@/lib/sizing/constants";
import { Product, Brand, GarmentSize, GarmentMeasurement, SizingDataSource } from "@/types";
import { Database } from "@/lib/supabase/types";
import { ProductRecommendationCard } from "@/components/recommendations/ProductRecommendationCard";
import {
  ArrowLeft,
  Globe,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  Package,
} from "lucide-react";
import Link from "next/link";
import { MEASUREMENT_TYPE_LABELS } from "@/lib/sizing/constants";

interface Props {
  params: Promise<{ productId: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { productId } = await params;
  const demo = DEMO_PRODUCTS.find((p) => p.id === productId);
  return {
    title: demo
      ? `${demo.productName} — FITLY Size Analysis`
      : "Product Size Analysis — FITLY",
    description: "Detailed garment sizing analysis and personalised size recommendation.",
  };
}

export default async function ProductRecommendPage({ params }: Props) {
  const { productId } = await params;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let product: Product | null = null;
  let brand: Brand | null = null;
  let isAuthenticated = false;
  let userFitPreference: string | null = null;

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      isAuthenticated = Boolean(user);

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("fit_preferences")
          .eq("id", user.id)
          .maybeSingle();
        userFitPreference = profile?.fit_preferences?.[0] ?? null;
      }

      const { data: dbProd } = await supabase
        .from("products")
        .select(`
          *,
          brands(*),
          clothing_categories(*),
          garment_sizes(*, garment_measurements(*)),
          sizing_data_sources(*)
        `)
        .eq("id", productId)
        .maybeSingle();

      if (dbProd) {
        product = mapDbProduct(dbProd);
        brand = product.brand ?? null;
      }
    } catch {
      // fallthrough
    }
  }

  // Demo data fallback
  if (!product) {
    product = DEMO_PRODUCTS.find((p) => p.id === productId) ?? null;
    if (product) {
      brand = SEED_BRANDS.find((b) => b.id === product!.brandId) ?? null;
    }
  }

  if (!product) notFound();

  const brandName = brand?.name ?? "Brand";
  const verifiedCount = (product.dataSources ?? []).filter(
    (ds) => ds.verificationStatus === "verified"
  ).length;

  return (
    <main className="min-h-screen bg-[#FAF8F5] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Breadcrumb */}
        <Link
          href="/recommend"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C574F] hover:text-[#141413] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Product Search
        </Link>

        {/* Product Overview */}
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-5">
          <div className="flex items-start gap-4">
            {product.productImageUrl ? (
              <img
                src={product.productImageUrl}
                alt={product.productName}
                className="w-20 h-20 object-cover rounded-lg border border-[#E8E3D9] shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-lg border border-[#E8E3D9] bg-[#F5F2EC] flex items-center justify-center text-[#B3ACA1] text-xs shrink-0">
                <Package className="w-6 h-6" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#967046] uppercase tracking-wider">{brandName}</p>
              <h1 className="text-xl font-bold font-serif text-[#141413] mt-0.5">{product.productName}</h1>
              {product.productCode && (
                <p className="text-xs text-[#B3ACA1] font-mono mt-1">{product.productCode}</p>
              )}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {product.fitType && (
                  <span className="text-[10px] font-medium text-[#66615A] bg-[#EFECE5] px-2 py-0.5 rounded-full">
                    {product.fitType} Fit
                  </span>
                )}
                {product.stretchLevel && product.stretchLevel !== "None" && (
                  <span className="text-[10px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                    {product.stretchLevel} Stretch
                  </span>
                )}
                {product.verificationStatus === "verified" ? (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Verified Measurements
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                    Unverified
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Fabric composition */}
          {product.fabricComposition && Object.keys(product.fabricComposition).length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#66615A] mb-1">Fabric Composition</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(product.fabricComposition).map(([fibre, pct]) => (
                  <span key={fibre} className="text-[11px] font-medium text-[#5C574F] bg-[#EFECE5] px-2 py-0.5 rounded-full">
                    {fibre} {pct}%
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Product links */}
          <div className="flex gap-3 flex-wrap">
            {product.productUrl && (
              <a
                href={product.productUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#66615A] hover:text-[#141413] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                View on brand website
              </a>
            )}
            {brand?.websiteUrl && (
              <a
                href={brand.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#66615A] hover:text-[#141413] transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                {brandName} website
              </a>
            )}
          </div>
        </div>

        {/* Size Recommendation */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-[#141413] uppercase tracking-wider">Size Recommendation</h2>
          <ProductRecommendationCard
            product={product}
            brandName={brandName}
            isAuthenticated={isAuthenticated}
            userFitPreference={userFitPreference}
          />
        </div>

        {/* Size Chart */}
        {product.sizes && product.sizes.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[#141413] uppercase tracking-wider">
              Documented Garment Measurements
            </h2>
            <div className="bg-white border border-[#E8E3D9] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#F5F2EC] border-b border-[#E8E3D9]">
                      <th className="text-left px-4 py-2.5 font-semibold text-[#66615A]">Size</th>
                      {getSizeColumns(product.sizes).map((col) => (
                        <th key={col} className="text-right px-3 py-2.5 font-semibold text-[#66615A] whitespace-nowrap">
                          {colLabel(col)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EDE7]">
                    {product.sizes.map((size) => (
                      <tr key={size.id} className="hover:bg-[#FAF8F5] transition-colors">
                        <td className="px-4 py-2.5 font-bold text-[#141413]">{size.sizeLabel}</td>
                        {getSizeColumns(product!.sizes!).map((col) => {
                          const val = (size.measurements as Record<string, number | null> | null)?.[col] ?? null;
                          return (
                            <td key={col} className="px-3 py-2.5 text-right text-[#5C574F]">
                              {val !== null ? `${val} cm` : <span className="text-[#C4BFB8]">—</span>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {product.sizes[0]?.measurements?.measurementType && (
                <div className="border-t border-[#E8E3D9] px-4 py-2.5 bg-[#FAF8F5]">
                  <p className="text-[10px] text-[#78716C]">
                    <strong>Measurement type:</strong>{" "}
                    {MEASUREMENT_TYPE_LABELS[product.sizes[0].measurements.measurementType]?.title ?? product.sizes[0].measurements.measurementType}
                    {" — "}
                    {MEASUREMENT_TYPE_LABELS[product.sizes[0].measurements.measurementType]?.explanation}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Data sources */}
        {(product.dataSources ?? []).length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[#141413] uppercase tracking-wider">
              Data Provenance ({verifiedCount} verified)
            </h2>
            <div className="space-y-2">
              {product.dataSources!.map((ds) => (
                <div key={ds.id} className="border border-[#E8E3D9] rounded-xl px-4 py-3 bg-white space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#141413]">{ds.sourceName}</p>
                    {ds.verificationStatus === "verified" ? (
                      <span className="shrink-0 flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" /> Verified
                      </span>
                    ) : (
                      <span className="shrink-0 text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                        {ds.verificationStatus}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#66615A]">{ds.sourceType}</p>
                  {ds.notes && <p className="text-[11px] text-[#78716C] italic">{ds.notes}</p>}
                  {ds.sourceUrl && (
                    <a
                      href={ds.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#66615A] hover:text-[#141413] transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Source URL
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

// ====================================================================
// Helpers
// ====================================================================

const MEASUREMENT_COLUMNS = [
  "chestCm", "waistCm", "hipCm", "shoulderWidthCm",
  "sleeveLengthCm", "garmentLengthCm", "inseamCm", "thighCm", "riseCm", "neckCm"
];

function getSizeColumns(sizes: GarmentSize[]): string[] {
  const present = new Set<string>();
  for (const size of sizes) {
    if (!size.measurements) continue;
    for (const col of MEASUREMENT_COLUMNS) {
      if ((size.measurements as unknown as Record<string, number | null>)[col] !== null) {
        present.add(col);
      }
    }
  }
  return MEASUREMENT_COLUMNS.filter((c) => present.has(c));
}

const COL_LABELS: Record<string, string> = {
  chestCm: "Chest", waistCm: "Waist", hipCm: "Hip",
  shoulderWidthCm: "Shoulder", sleeveLengthCm: "Sleeve",
  garmentLengthCm: "Length", inseamCm: "Inseam",
  thighCm: "Thigh", riseCm: "Rise", neckCm: "Neck",
};
function colLabel(col: string): string { return COL_LABELS[col] ?? col; }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapDbProduct(p: any): Product {
  const cat = p.clothing_categories;
  const brandObj = p.brands;
  const sizes: GarmentSize[] = (p.garment_sizes ?? []).map((rawSize: Database["public"]["Tables"]["garment_sizes"]["Row"] & { garment_measurements?: Database["public"]["Tables"]["garment_measurements"]["Row"] | Database["public"]["Tables"]["garment_measurements"]["Row"][] }) => {
    const rawM = Array.isArray(rawSize.garment_measurements)
      ? rawSize.garment_measurements[0]
      : rawSize.garment_measurements;
    const measurementsObj: GarmentMeasurement | null = rawM ? {
      id: rawM.id, garmentSizeId: rawM.garment_size_id,
      chestCm: rawM.chest_cm, waistCm: rawM.waist_cm, hipCm: rawM.hip_cm,
      shoulderWidthCm: rawM.shoulder_width_cm, garmentLengthCm: rawM.garment_length_cm,
      sleeveLengthCm: rawM.sleeve_length_cm, inseamCm: rawM.inseam_cm,
      thighCm: rawM.thigh_cm, riseCm: rawM.rise_cm, neckCm: rawM.neck_cm,
      measurementType: rawM.measurement_type, measurementNotes: rawM.measurement_notes,
      createdAt: rawM.created_at, updatedAt: rawM.updated_at,
    } : null;
    return {
      id: rawSize.id, productId: rawSize.product_id, sizeLabel: rawSize.size_label,
      sizeSystem: rawSize.size_system, sortOrder: rawSize.sort_order,
      isAvailable: rawSize.is_available, createdAt: rawSize.created_at,
      measurements: measurementsObj,
    };
  });
  const dataSources: SizingDataSource[] = (p.sizing_data_sources ?? []).map((ds: Database["public"]["Tables"]["sizing_data_sources"]["Row"]) => ({
    id: ds.id, productId: ds.product_id, sourceName: ds.source_name,
    sourceUrl: ds.source_url, sourceType: ds.source_type,
    verificationStatus: ds.verification_status, collectedAt: ds.collected_at,
    lastVerifiedAt: ds.last_verified_at, notes: ds.notes, createdAt: ds.created_at,
  }));
  return {
    id: p.id, brandId: p.brand_id, categoryId: p.category_id,
    productName: p.product_name, productSlug: p.product_slug,
    productUrl: p.product_url, productImageUrl: p.product_image_url,
    productCode: p.product_code, genderCategory: p.gender_category,
    fitType: p.fit_type, fabricComposition: (p.fabric_composition as Record<string, number | string>) ?? {},
    stretchLevel: p.stretch_level, productDescription: p.product_description,
    dataSource: p.data_source, verificationStatus: p.verification_status,
    isActive: p.is_active, createdAt: p.created_at, updatedAt: p.updated_at,
    brand: brandObj ? {
      id: brandObj.id, name: brandObj.name, slug: brandObj.slug,
      websiteUrl: brandObj.website_url, logoUrl: brandObj.logo_url,
      countryOfOrigin: brandObj.country_of_origin, description: brandObj.description,
      isActive: brandObj.is_active, createdAt: brandObj.created_at, updatedAt: brandObj.updated_at,
    } : undefined,
    category: cat ? {
      id: cat.id, name: cat.name, slug: cat.slug,
      parentCategoryId: cat.parent_category_id, description: cat.description,
      createdAt: cat.created_at,
    } : undefined,
    sizes, dataSources,
  };
}

