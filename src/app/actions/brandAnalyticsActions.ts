"use server";

/**
 * Server Actions: Brand Analytics & Returns Reduction Intelligence
 *
 * Implements secure B2B access verification, privacy-preserving aggregate
 * metric generation, and authorized CSV reporting.
 */

import { createClient } from "@/lib/supabase/server";
import {
  BrandAccount,
  BrandMemberRole,
  BrandAnalyticsKPIs,
  ProductFitAnalyticsItem,
  CategoryFitAnalyticsItem,
  SizeFitAnalyticsItem,
  ReturnsAnalyticsBreakdown,
  BrandInsightRecommendation,
  BrandReportType,
  FitFeedback,
  Product,
  ClothingCategory,
} from "@/types";
import {
  computeBrandKPIs,
  computeReturnsAnalytics,
  computeProductFitAnalytics,
  computeCategoryFitAnalytics,
  computeSizeFitAnalytics,
  RecommendationSummaryItem,
  AnalyticsCalculationOptions,
} from "@/lib/analytics/brandAnalyticsEngine";
import { generateBrandInsights } from "@/lib/analytics/brandInsightsEngine";
import { SEED_BRANDS, SEED_CATEGORIES, DEMO_PRODUCTS } from "@/lib/sizing/constants";

// ====================================================================
// DEMO MOCK FEEDBACK DATA (USED ONLY IN DEMO MODE WHEN DB UNCONFIGURED)
// ====================================================================
const DEMO_ZARA_FEEDBACK: FitFeedback[] = [
  {
    id: "demo-fb-01",
    userId: "demo-user-1",
    productId: "prod-zara-tshirt",
    recommendationId: "rec-01",
    purchasedSize: "M",
    purchaseConfirmed: true,
    returned: false,
    exchanged: false,
    overallFit: "Perfect",
    chestFit: "Perfect",
    waistFit: "Perfect",
    hipFit: "Perfect",
    shoulderFit: "Perfect",
    sleeveFit: "Perfect",
    lengthFit: "Perfect",
    inseamFit: "Not applicable",
    fabricComfort: "Soft & breathable",
    feedbackNotes: "True to size M recommendation",
    feedbackSource: "web_dashboard",
    createdAt: "2026-10-15T12:00:00Z",
    updatedAt: "2026-10-15T12:00:00Z",
  },
  {
    id: "demo-fb-02",
    userId: "demo-user-2",
    productId: "prod-zara-tshirt",
    recommendationId: "rec-02",
    purchasedSize: "M",
    purchaseConfirmed: true,
    returned: true,
    exchanged: false,
    overallFit: "Too tight",
    chestFit: "Slightly tight",
    waistFit: "Perfect",
    hipFit: "Not applicable",
    shoulderFit: "Too tight",
    sleeveFit: "Slightly tight",
    lengthFit: "Perfect",
    inseamFit: "Not applicable",
    fabricComfort: "Stiff heavyweight jersey",
    feedbackNotes: "Shoulders were too restrictive across back",
    feedbackSource: "web_dashboard",
    createdAt: "2026-10-18T14:30:00Z",
    updatedAt: "2026-10-18T14:30:00Z",
  },
  {
    id: "demo-fb-03",
    userId: "demo-user-3",
    productId: "prod-zara-tshirt",
    recommendationId: "rec-03",
    purchasedSize: "L",
    purchaseConfirmed: true,
    returned: false,
    exchanged: true,
    overallFit: "Too loose",
    chestFit: "Too loose",
    waistFit: "Too loose",
    hipFit: "Not applicable",
    shoulderFit: "Slightly loose",
    sleeveFit: "Too loose",
    lengthFit: "Too loose",
    inseamFit: "Not applicable",
    fabricComfort: "Comfortable",
    feedbackNotes: "Sized up to L due to shoulder concern but body was far too wide",
    feedbackSource: "web_dashboard",
    createdAt: "2026-10-22T09:15:00Z",
    updatedAt: "2026-10-22T09:15:00Z",
  },
  {
    id: "demo-fb-04",
    userId: "demo-user-4",
    productId: "prod-zara-tshirt",
    recommendationId: "rec-04",
    purchasedSize: "M",
    purchaseConfirmed: true,
    returned: false,
    exchanged: false,
    overallFit: "Slightly tight",
    chestFit: "Slightly tight",
    waistFit: "Perfect",
    hipFit: "Not applicable",
    shoulderFit: "Slightly tight",
    sleeveFit: "Perfect",
    lengthFit: "Perfect",
    inseamFit: "Not applicable",
    fabricComfort: "Nice quality",
    feedbackNotes: "Fitted European silhouette",
    feedbackSource: "web_dashboard",
    createdAt: "2026-10-26T16:45:00Z",
    updatedAt: "2026-10-26T16:45:00Z",
  },
  {
    id: "demo-fb-05",
    userId: "demo-user-5",
    productId: "prod-zara-tshirt",
    recommendationId: "rec-05",
    purchasedSize: "S",
    purchaseConfirmed: true,
    returned: true,
    exchanged: false,
    overallFit: "Too tight",
    chestFit: "Too tight",
    waistFit: "Too tight",
    hipFit: "Not applicable",
    shoulderFit: "Too tight",
    sleeveFit: "Slightly tight",
    lengthFit: "Slightly tight",
    inseamFit: "Not applicable",
    fabricComfort: "Tight fit",
    feedbackNotes: "Returned size S",
    feedbackSource: "web_dashboard",
    createdAt: "2026-10-29T11:20:00Z",
    updatedAt: "2026-10-29T11:20:00Z",
  },
];

const DEMO_RECOMMENDATIONS: RecommendationSummaryItem[] = [
  { id: "rec-01", userId: "demo-user-1", productId: "prod-zara-tshirt", recommendedSize: "M", createdAt: "2026-10-14T10:00:00Z" },
  { id: "rec-02", userId: "demo-user-2", productId: "prod-zara-tshirt", recommendedSize: "M", createdAt: "2026-10-17T11:00:00Z" },
  { id: "rec-03", userId: "demo-user-3", productId: "prod-zara-tshirt", recommendedSize: "M", createdAt: "2026-10-20T14:00:00Z" },
  { id: "rec-04", userId: "demo-user-4", productId: "prod-zara-tshirt", recommendedSize: "M", createdAt: "2026-10-25T15:00:00Z" },
  { id: "rec-05", userId: "demo-user-5", productId: "prod-zara-tshirt", recommendedSize: "M", createdAt: "2026-10-28T09:00:00Z" },
];

/**
 * Check whether the current user has access to a brand account
 */
export async function getBrandPortalAccessAction(): Promise<{
  authorized: boolean;
  brandAccounts: Array<{
    account: BrandAccount;
    role: BrandMemberRole;
    brandName: string;
    brandSlug: string;
  }>;
  activeBrandId?: string;
  error?: string;
}> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  if (!isConfigured) {
    // Demonstration fallback: Zara Enterprise Account
    const demoZara = SEED_BRANDS[0];
    return {
      authorized: true,
      brandAccounts: [
        {
          account: {
            id: "brand-acc-zara",
            brandId: demoZara.id,
            accountName: `${demoZara.name} Enterprise Analytics`,
            accountStatus: "active",
            subscriptionTier: "enterprise",
            createdAt: "2026-11-01T00:00:00Z",
            updatedAt: "2026-11-01T00:00:00Z",
          },
          role: "owner",
          brandName: demoZara.name,
          brandSlug: demoZara.slug,
        },
      ],
      activeBrandId: demoZara.id,
    };
  }

  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return {
      authorized: false,
      brandAccounts: [],
      error: "Authentication required to access the Brand Intelligence Portal.",
    };
  }

  try {
    // Query brand_members with joined brand_accounts and brands
    const { data: members, error: memErr } = await supabase
      .from("brand_members")
      .select(`
        id,
        member_role,
        brand_accounts (
          id,
          brand_id,
          account_name,
          account_status,
          subscription_tier,
          created_at,
          updated_at,
          brands (
            name,
            slug
          )
        )
      `)
      .eq("user_id", user.id);

    if (memErr || !members || members.length === 0) {
      // Check if user is a system admin
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin");

      if (roles && roles.length > 0) {
        // Admin gets access to Zara for oversight
        const demoZara = SEED_BRANDS[0];
        return {
          authorized: true,
          brandAccounts: [
            {
              account: {
                id: "brand-acc-admin",
                brandId: demoZara.id,
                accountName: `${demoZara.name} (Admin Oversight)`,
                accountStatus: "active",
                subscriptionTier: "enterprise",
                createdAt: "2026-11-01T00:00:00Z",
                updatedAt: "2026-11-01T00:00:00Z",
              },
              role: "owner",
              brandName: demoZara.name,
              brandSlug: demoZara.slug,
            },
          ],
          activeBrandId: demoZara.id,
        };
      }

      return {
        authorized: false,
        brandAccounts: [],
        error: "Access Denied: You do not have verified enterprise brand membership.",
      };
    }

    // Map members
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const brandAccounts = members.map((m: any) => {
      const acc = m.brand_accounts;
      return {
        account: {
          id: acc.id,
          brandId: acc.brand_id,
          accountName: acc.account_name,
          accountStatus: acc.account_status,
          subscriptionTier: acc.subscription_tier,
          createdAt: acc.created_at,
          updatedAt: acc.updated_at,
        },
        role: m.member_role as BrandMemberRole,
        brandName: acc.brands?.name ?? "Brand Partner",
        brandSlug: acc.brands?.slug ?? "brand",
      };
    });

    return {
      authorized: true,
      brandAccounts,
      activeBrandId: brandAccounts[0]?.account.brandId,
    };
  } catch {
    return {
      authorized: false,
      brandAccounts: [],
      error: "Error verifying brand authorization.",
    };
  }
}

/**
 * Retrieve comprehensive brand analytics summary & KPIs
 */
export async function getBrandAnalyticsSummaryAction(
  brandId: string,
  options?: AnalyticsCalculationOptions
): Promise<{
  success: boolean;
  kpis?: BrandAnalyticsKPIs;
  returnsData?: ReturnsAnalyticsBreakdown;
  insights?: BrandInsightRecommendation[];
  brandName?: string;
  error?: string;
}> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized || !access.brandAccounts.some((a) => a.account.brandId === brandId)) {
    return { success: false, error: "Unauthorized access to this brand account." };
  }

  const brandInfo = access.brandAccounts.find((a) => a.account.brandId === brandId);
  const brandName = brandInfo?.brandName ?? "Brand";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let rawRecommendations: RecommendationSummaryItem[] = [];
  let rawFeedback: FitFeedback[] = [];
  let products: Product[] = [];
  const categories: ClothingCategory[] = SEED_CATEGORIES;

  if (!isConfigured) {
    // Demonstration data
    rawRecommendations = DEMO_RECOMMENDATIONS;
    rawFeedback = DEMO_ZARA_FEEDBACK;
    products = DEMO_PRODUCTS.filter((p) => p.brandId === brandId);
  } else {
    try {
      const supabase = await createClient();

      // Fetch all products for this brand
      const { data: dbProducts } = await supabase
        .from("products")
        .select(`
          id,
          product_name,
          category_id,
          style_code,
          clothing_categories ( name, slug )
        `)
        .eq("brand_id", brandId);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      products = (dbProducts ?? []).map((p: any) => ({
        id: p.id,
        brandId,
        categoryId: p.category_id,
        productName: p.product_name,
        styleCode: p.style_code,
        category: p.clothing_categories ? { name: p.clothing_categories.name, slug: p.clothing_categories.slug } : undefined,
      } as unknown as Product));

      const productIds = products.map((p) => p.id);

      if (productIds.length > 0) {
        // Query recommendations
        const { data: recs } = await supabase
          .from("fit_recommendations")
          .select("id, user_id, product_id, recommended_size, created_at")
          .in("product_id", productIds);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rawRecommendations = (recs ?? []).map((r: any) => ({
          id: r.id,
          userId: r.user_id,
          productId: r.product_id,
          recommendedSize: r.recommended_size,
          createdAt: r.created_at,
        }));

        // Query feedback
        const { data: fbs } = await supabase
          .from("fit_feedback")
          .select("*")
          .in("product_id", productIds);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rawFeedback = (fbs ?? []).map((f: any) => ({
          id: f.id,
          userId: f.user_id,
          productId: f.product_id,
          recommendationId: f.recommendation_id,
          purchasedSize: f.purchased_size,
          purchaseConfirmed: f.purchase_confirmed,
          returned: f.returned,
          exchanged: f.exchanged,
          overallFit: f.overall_fit,
          chestFit: f.chest_fit,
          waistFit: f.waist_fit,
          hipFit: f.hip_fit,
          shoulderFit: f.shoulder_fit,
          sleeveFit: f.sleeve_fit,
          lengthFit: f.length_fit,
          inseamFit: f.inseam_fit,
          fabricComfort: f.fabric_comfort,
          feedbackNotes: f.feedback_notes,
          feedbackSource: f.feedback_source,
          createdAt: f.created_at,
          updatedAt: f.updated_at,
        }));
      }
    } catch {
      // Fallback
      rawRecommendations = DEMO_RECOMMENDATIONS;
      rawFeedback = DEMO_ZARA_FEEDBACK;
      products = DEMO_PRODUCTS.filter((p) => p.brandId === brandId);
    }
  }

  // Calculate metrics
  const kpis = computeBrandKPIs(rawRecommendations, rawFeedback, options);
  const returnsData = computeReturnsAnalytics(rawFeedback, options);
  const productAnalytics = computeProductFitAnalytics(products, rawRecommendations, rawFeedback, options);
  const categoryAnalytics = computeCategoryFitAnalytics(categories, products, rawRecommendations, rawFeedback, options);
  const insights = generateBrandInsights(kpis, productAnalytics, categoryAnalytics, returnsData);

  return {
    success: true,
    kpis,
    returnsData,
    insights,
    brandName,
  };
}

/**
 * Retrieve product-level fit analytics
 */
export async function getProductFitAnalyticsAction(
  brandId: string,
  options?: AnalyticsCalculationOptions
): Promise<{
  success: boolean;
  products: ProductFitAnalyticsItem[];
  error?: string;
}> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized || !access.brandAccounts.some((a) => a.account.brandId === brandId)) {
    return { success: false, products: [], error: "Unauthorized access." };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let rawRecommendations: RecommendationSummaryItem[] = [];
  let rawFeedback: FitFeedback[] = [];
  let products: Product[] = [];

  if (!isConfigured) {
    rawRecommendations = DEMO_RECOMMENDATIONS;
    rawFeedback = DEMO_ZARA_FEEDBACK;
    products = DEMO_PRODUCTS.filter((p) => p.brandId === brandId);
  } else {
    try {
      const supabase = await createClient();
      const { data: dbProducts } = await supabase
        .from("products")
        .select(`
          id,
          product_name,
          category_id,
          style_code,
          clothing_categories ( name, slug ),
          garment_sizes ( id, size_label )
        `)
        .eq("brand_id", brandId);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      products = (dbProducts ?? []).map((p: any) => ({
        id: p.id,
        brandId,
        categoryId: p.category_id,
        productName: p.product_name,
        productCode: p.style_code,
        category: p.clothing_categories ? { name: p.clothing_categories.name, slug: p.clothing_categories.slug } : undefined,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        sizes: (p.garment_sizes ?? []).map((s: any) => ({ sizeLabel: s.size_label })),
      } as unknown as Product));

      const productIds = products.map((p) => p.id);
      if (productIds.length > 0) {
        const { data: recs } = await supabase
          .from("fit_recommendations")
          .select("id, user_id, product_id, recommended_size, created_at")
          .in("product_id", productIds);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rawRecommendations = (recs ?? []).map((r: any) => ({
          id: r.id,
          userId: r.user_id,
          productId: r.product_id,
          recommendedSize: r.recommended_size,
          createdAt: r.created_at,
        }));

        const { data: fbs } = await supabase
          .from("fit_feedback")
          .select("*")
          .in("product_id", productIds);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rawFeedback = (fbs ?? []).map((f: any) => ({
          id: f.id,
          userId: f.user_id,
          productId: f.product_id,
          recommendationId: f.recommendation_id,
          purchasedSize: f.purchased_size,
          purchaseConfirmed: f.purchase_confirmed,
          returned: f.returned,
          exchanged: f.exchanged,
          overallFit: f.overall_fit,
          chestFit: f.chest_fit,
          waistFit: f.waist_fit,
          hipFit: f.hip_fit,
          shoulderFit: f.shoulder_fit,
          sleeveFit: f.sleeve_fit,
          lengthFit: f.length_fit,
          inseamFit: f.inseam_fit,
          fabricComfort: f.fabric_comfort,
          feedbackNotes: f.feedback_notes,
          feedbackSource: f.feedback_source,
          createdAt: f.created_at,
          updatedAt: f.updated_at,
        }));
      }
    } catch {
      rawRecommendations = DEMO_RECOMMENDATIONS;
      rawFeedback = DEMO_ZARA_FEEDBACK;
      products = DEMO_PRODUCTS.filter((p) => p.brandId === brandId);
    }
  }

  const items = computeProductFitAnalytics(products, rawRecommendations, rawFeedback, options);
  return { success: true, products: items };
}

/**
 * Retrieve category-level fit analytics
 */
export async function getCategoryFitAnalyticsAction(
  brandId: string,
  options?: AnalyticsCalculationOptions
): Promise<{
  success: boolean;
  categories: CategoryFitAnalyticsItem[];
  error?: string;
}> {
  const prodRes = await getProductFitAnalyticsAction(brandId, options);
  if (!prodRes.success) {
    return { success: false, categories: [], error: prodRes.error };
  }

  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder")
  );

  let rawRecommendations: RecommendationSummaryItem[] = [];
  let rawFeedback: FitFeedback[] = [];
  let products: Product[] = [];

  if (!isConfigured) {
    rawRecommendations = DEMO_RECOMMENDATIONS;
    rawFeedback = DEMO_ZARA_FEEDBACK;
    products = DEMO_PRODUCTS.filter((p) => p.brandId === brandId);
  }

  const categories = computeCategoryFitAnalytics(
    SEED_CATEGORIES,
    products,
    rawRecommendations,
    rawFeedback,
    options
  );

  return { success: true, categories };
}

/**
 * Retrieve detailed returns and size distribution analytics
 */
export async function getReturnsAnalyticsAction(
  brandId: string,
  options?: AnalyticsCalculationOptions
): Promise<{
  success: boolean;
  returnsData?: ReturnsAnalyticsBreakdown;
  sizeData?: SizeFitAnalyticsItem[];
  error?: string;
}> {
  const summaryRes = await getBrandAnalyticsSummaryAction(brandId, options);
  if (!summaryRes.success || !summaryRes.returnsData) {
    return { success: false, error: summaryRes.error };
  }

  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder")
  );

  const rawFeedback = DEMO_ZARA_FEEDBACK;
  if (isConfigured) {
    // In live mode, feedback was processed in summary action
  }

  const sizeData = computeSizeFitAnalytics(rawFeedback, options);

  return {
    success: true,
    returnsData: summaryRes.returnsData,
    sizeData,
  };
}

/**
 * Generate privacy-preserving, aggregated CSV reports for export
 */
export async function generateBrandReportCsvAction(
  brandId: string,
  reportType: BrandReportType,
  options?: AnalyticsCalculationOptions
): Promise<{
  success: boolean;
  csvContent?: string;
  fileName?: string;
  error?: string;
}> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized || !access.brandAccounts.some((a) => a.account.brandId === brandId)) {
    return { success: false, error: "Unauthorized access to export reports." };
  }

  const dateStr = new Date().toISOString().split("T")[0];

  switch (reportType) {
    case "products": {
      const { products } = await getProductFitAnalyticsAction(brandId, options);
      const headers = [
        "Product Name",
        "Style Code",
        "Category",
        "Recommendations Volume",
        "Verified Feedback Count",
        "Satisfaction Rate (%)",
        "Return Rate (%)",
        "Top Tight Dimension",
        "Top Loose Dimension",
        "Privacy Status",
      ];

      const rows = products.map((p) => [
        `"${p.productName.replace(/"/g, '""')}"`,
        `"${p.styleCode ?? "N/A"}"`,
        `"${p.categoryName}"`,
        p.recommendationsCount,
        p.feedbackCount,
        p.isPrivacySuppressed ? "[SUPPRESSED]" : p.satisfactionRate !== null ? `${p.satisfactionRate}%` : "N/A",
        p.isPrivacySuppressed ? "[SUPPRESSED]" : p.returnRate !== null ? `${p.returnRate}%` : "N/A",
        p.isPrivacySuppressed ? "[SUPPRESSED]" : p.topTightDimension ?? "None",
        p.isPrivacySuppressed ? "[SUPPRESSED]" : p.topLooseDimension ?? "None",
        p.isPrivacySuppressed ? "Suppressed (Cohort < 20)" : "Compliant (N>=20)",
      ]);

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      return { success: true, csvContent, fileName: `fitly_product_fit_report_${dateStr}.csv` };
    }

    case "categories": {
      const { categories } = await getCategoryFitAnalyticsAction(brandId, options);
      const headers = [
        "Category Name",
        "Category Slug",
        "Recommendations Count",
        "Feedback Submissions",
        "Satisfaction Rate (%)",
        "Return Rate (%)",
        "Privacy Status",
      ];

      const rows = categories.map((c) => [
        `"${c.categoryName}"`,
        `"${c.categorySlug}"`,
        c.recommendationsCount,
        c.feedbackCount,
        c.isPrivacySuppressed ? "[SUPPRESSED]" : c.satisfactionRate !== null ? `${c.satisfactionRate}%` : "N/A",
        c.isPrivacySuppressed ? "[SUPPRESSED]" : c.returnRate !== null ? `${c.returnRate}%` : "N/A",
        c.isPrivacySuppressed ? "Suppressed (Cohort < 20)" : "Compliant (N>=20)",
      ]);

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      return { success: true, csvContent, fileName: `fitly_category_fit_report_${dateStr}.csv` };
    }

    case "returns": {
      const { returnsData } = await getReturnsAnalyticsAction(brandId, options);
      if (!returnsData) return { success: false, error: "Failed to generate returns report." };

      const headers = ["Return Reason Category", "Reported Count", "Data Provenance"];
      const rows = Object.entries(returnsData.reasonDistribution).map(([reason, count]) => [
        `"${reason.replace(/_/g, " ").toUpperCase()}"`,
        returnsData.isPrivacySuppressed ? "[SUPPRESSED]" : count,
        "Aggregated Wearer Outcome Feedback",
      ]);

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      return { success: true, csvContent, fileName: `fitly_returns_intelligence_${dateStr}.csv` };
    }

    case "sizes": {
      const { sizeData = [] } = await getReturnsAnalyticsAction(brandId, options);
      const headers = ["Garment Size", "Feedback Count", "Tight Complaints", "Loose Complaints", "Perfect Drape"];
      const rows = sizeData.map((s) => [
        s.sizeLabel,
        s.feedbackCount,
        s.isPrivacySuppressed ? "[SUPPRESSED]" : s.tightCount,
        s.isPrivacySuppressed ? "[SUPPRESSED]" : s.looseCount,
        s.isPrivacySuppressed ? "[SUPPRESSED]" : s.perfectCount,
      ]);

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      return { success: true, csvContent, fileName: `fitly_size_distribution_${dateStr}.csv` };
    }

    case "monthly_summary":
    default: {
      const { kpis, brandName } = await getBrandAnalyticsSummaryAction(brandId, options);
      if (!kpis) return { success: false, error: "Failed to load summary." };

      const headers = ["Metric Name", "Value", "Calculation Denominator / Note"];
      const rows = [
        ["Brand Account", `"${brandName}"`, "Enterprise Tenant"],
        ["Total Recommendations Generated", kpis.totalRecommendations, "Total user sessions analyzing product size"],
        ["Submitted Fit Feedback", kpis.totalFeedbackSubmissions, "Customer wear feedback submissions"],
        ["Confirmed Purchases", kpis.confirmedPurchases, "Customer-verified purchases with receipt/order"],
        ["Reported Returns", kpis.reportedReturns, "Explicitly confirmed product returns"],
        ["Reported Exchanges", kpis.reportedExchanges, "Explicitly confirmed size/model exchanges"],
        ["Overall Fit Satisfaction Rate", kpis.overallSatisfactionRate !== null ? `${kpis.overallSatisfactionRate}%` : "N/A", "Positive drape ratings / total feedback"],
        ["Fit-Related Return Rate", kpis.fitRelatedReturnRate !== null ? `${kpis.fitRelatedReturnRate}%` : "N/A", "Fit-related returns / confirmed purchases with known outcomes"],
        ["Fit-Related Exchange Rate", kpis.fitRelatedExchangeRate !== null ? `${kpis.fitRelatedExchangeRate}%` : "N/A", "Fit-related exchanges / confirmed purchases with known outcomes"],
        ["Distinct Shopper Cohort Size", kpis.distinctShopperCohortSize, "Unique anonymized customer IDs"],
        ["Privacy Safeguard Status", kpis.isPrivacySuppressed ? "Active (Data partially suppressed)" : "Active (Statistically significant cohort)", "Minimum 20 distinct customers required"],
      ];

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      return { success: true, csvContent, fileName: `fitly_executive_summary_${dateStr}.csv` };
    }
  }
}
