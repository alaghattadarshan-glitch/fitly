import React from "react";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SEED_BRANDS } from "@/lib/sizing/constants";
import { Brand } from "@/types";
import { AdminBrandsView } from "@/components/admin/AdminBrandsView";

export const metadata: Metadata = {
  title: "Brand Registry — FITLY Admin",
  description: "Manage registered fashion brands and directory status.",
};

export default async function AdminBrandsPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let brands: Brand[] = SEED_BRANDS;

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const { data: dbBrands } = await supabase
        .from("brands")
        .select("*")
        .order("name", { ascending: true });

      if (dbBrands && dbBrands.length > 0) {
        const { data: products } = await supabase
          .from("products")
          .select("brand_id, verification_status");

        const countMap = new Map<string, { total: number; verified: number }>();
        (products || []).forEach((p) => {
          const current = countMap.get(p.brand_id) || { total: 0, verified: 0 };
          current.total++;
          if (p.verification_status === "verified") {
            current.verified++;
          }
          countMap.set(p.brand_id, current);
        });

        brands = dbBrands.map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
          websiteUrl: b.website_url,
          logoUrl: b.logo_url,
          countryOfOrigin: b.country_of_origin,
          description: b.description,
          isActive: b.is_active,
          createdAt: b.created_at,
          updatedAt: b.updated_at,
          productCount: countMap.get(b.id)?.total ?? 0,
          verifiedProductCount: countMap.get(b.id)?.verified ?? 0,
        }));
      }
    } catch {
      brands = SEED_BRANDS;
    }
  }

  return <AdminBrandsView initialBrands={brands} />;
}
