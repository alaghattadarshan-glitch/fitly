import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FitFeedbackForm } from "@/components/feedback/FitFeedbackForm";
import { DEMO_PRODUCTS, SEED_BRANDS } from "@/lib/sizing/constants";

interface Props {
  params: Promise<{ recommendationId: string }>;
}

export const metadata: Metadata = {
  title: "Submit Fit Feedback — FITLY",
  description: "Report real-world sizing and fit accuracy for your recommended garment.",
};

export default async function NewFitFeedbackPage({ params }: Props) {
  const { recommendationId } = await params;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let productName = "Clothing Product";
  let brandName = "Fashion Brand";
  let recommendedSize = "M";
  let productId: string | undefined = undefined;

  if (isConfigured) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      redirect(`/login?redirect_to=/dashboard/fit-feedback/new/${recommendationId}`);
    }

    try {
      // Query fit_recommendations with joined product and brand
      const { data: rec } = await supabase
        .from("fit_recommendations")
        .select(`
          id,
          product_id,
          recommended_size,
          products (
            id,
            product_name,
            brands (
              name
            )
          )
        `)
        .eq("id", recommendationId)
        .maybeSingle();

      if (rec) {
        recommendedSize = rec.recommended_size || "M";
        productId = rec.product_id;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const prod = rec.products as any;
        if (prod) {
          productName = prod.product_name ?? productName;
          if (prod.brands) {
            brandName = prod.brands.name ?? brandName;
          }
        }
      }
    } catch {
      // Demo / fallback handling
    }
  }

  // If productId matches a demo product, use demo metadata
  if (productId) {
    const demo = DEMO_PRODUCTS.find((p) => p.id === productId);
    if (demo) {
      productName = demo.productName;
      const b = SEED_BRANDS.find((b) => b.id === demo.brandId);
      if (b) brandName = b.name;
    }
  }

  return (
    <div className="py-6">
      <FitFeedbackForm
        recommendationId={recommendationId}
        productId={productId}
        initialRecommendedSize={recommendedSize}
        productName={productName}
        brandName={brandName}
      />
    </div>
  );
}

