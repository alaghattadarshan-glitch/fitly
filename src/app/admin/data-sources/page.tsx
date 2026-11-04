import React from "react";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { DEMO_PRODUCTS, SEED_BRANDS } from "@/lib/sizing/constants";
import { AdminDataSourcesView, ExtendedDataSource } from "@/components/admin/AdminDataSourcesView";

export const metadata: Metadata = {
  title: "Sizing Data Sources & Audit — FITLY Admin",
  description: "Track data source provenance, tech packs, physical measurements, and verification logs.",
};

export default async function AdminDataSourcesPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let sources: ExtendedDataSource[] = [];

  // Fallback demo sources
  DEMO_PRODUCTS.forEach((prod) => {
    const brand = SEED_BRANDS.find((b) => b.id === prod.brandId);
    (prod.dataSources || []).forEach((ds) => {
      sources.push({
        ...ds,
        productName: prod.productName,
        brandName: brand?.name,
      });
    });
  });

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const { data: dbSources } = await supabase
        .from("sizing_data_sources")
        .select(`
          *,
          products (
            id,
            product_name,
            brands (name)
          )
        `)
        .order("created_at", { ascending: false });

      if (dbSources && dbSources.length > 0) {
        sources = dbSources.map((rawDs) => {
          const ds = rawDs as unknown as {
            id: string;
            product_id: string | null;
            source_name: string;
            source_url: string | null;
            source_type: "Official brand size chart" | "Official product specification" | "Manufacturer data" | "Manually measured garment" | "User submitted" | "Imported catalog";
            verification_status: "verified" | "unverified" | "pending_review" | "rejected";
            collected_at: string;
            last_verified_at: string | null;
            notes: string | null;
            created_at: string;
            products?: {
              product_name?: string;
              brands?: { name?: string };
            };
          };

          return {
            id: ds.id,
            productId: ds.product_id,
            sourceName: ds.source_name,
            sourceUrl: ds.source_url,
            sourceType: ds.source_type,
            verificationStatus: ds.verification_status,
            collectedAt: ds.collected_at,
            lastVerifiedAt: ds.last_verified_at,
            notes: ds.notes,
            createdAt: ds.created_at,
            productName: ds.products?.product_name,
            brandName: ds.products?.brands?.name,
          };
        });
      }
    } catch {
      // Keep demo fallback
    }
  }

  return <AdminDataSourcesView initialSources={sources} />;
}
