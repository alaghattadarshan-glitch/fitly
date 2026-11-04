import React from "react";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ProductResultsView } from "@/components/find-my-size/ProductResultsView";
import { ProductResolutionResult } from "@/lib/products/productResolver";
import { SizeRecommendationResult } from "@/lib/sizing/recommendationTypes";
import { IdentificationStatus, MatchingStatus, Product } from "@/types";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Product Fit Results — FITLY (${id.slice(0, 8)})`,
    description: "Your personalized FITLY size recommendation based on verified garment specifications.",
  };
}

export default async function ProductLinkResultPage({ params }: Props) {
  const { id } = await params;

  let initialResolution: ProductResolutionResult | null = null;
  const initialRecommendation: SizeRecommendationResult | null = null;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const { data: analysis } = await supabase
        .from("product_link_analyses")
        .select(`
          *,
          products(*),
          fit_recommendations(*)
        `)
        .eq("id", id)
        .maybeSingle();

      if (analysis) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rawMeta = analysis.extracted_metadata as any;
        initialResolution = {
          submittedUrl: analysis.submitted_url,
          normalizedUrl: analysis.normalized_url,
          retailerDomain: analysis.retailer_domain,
          retailerName: rawMeta?.brandName ?? analysis.retailer_domain,
          identificationStatus: analysis.identification_status as IdentificationStatus,
          matchingStatus: analysis.matching_status as MatchingStatus,
          matchingScore: analysis.matching_score ? Number(analysis.matching_score) : null,
          extractedMetadata: rawMeta,
          matchedProduct: (analysis.products as unknown as Product) ?? null,
          alternativeMatches: [],
        };
      }
    } catch {
      // Fallback to client hydration
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF8F5] py-12 px-4 sm:px-6 lg:px-8">
      <ProductResultsView
        analysisId={id}
        initialResolution={initialResolution}
        initialRecommendation={initialRecommendation}
      />
    </main>
  );
}
