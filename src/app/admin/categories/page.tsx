import React from "react";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SEED_CATEGORIES } from "@/lib/sizing/constants";
import { ClothingCategory } from "@/types";
import { AdminCategoriesView } from "@/components/admin/AdminCategoriesView";

export const metadata: Metadata = {
  title: "Categories & Rules — FITLY Admin",
  description: "Manage clothing categories and dimensional measurement schemas.",
};

export default async function AdminCategoriesPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let categories: ClothingCategory[] = SEED_CATEGORIES;

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const { data: dbCategories } = await supabase
        .from("clothing_categories")
        .select("*")
        .order("name", { ascending: true });

      if (dbCategories && dbCategories.length > 0) {
        categories = dbCategories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          parentCategoryId: c.parent_category_id,
          description: c.description,
          createdAt: c.created_at,
        }));
      }
    } catch {
      categories = SEED_CATEGORIES;
    }
  }

  return <AdminCategoriesView initialCategories={categories} />;
}
