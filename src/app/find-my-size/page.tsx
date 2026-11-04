import React from "react";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { FindMySizeView } from "@/components/find-my-size/FindMySizeView";

export const metadata: Metadata = {
  title: "Find My Size — Universal Link Intelligence — FITLY",
  description:
    "Paste any clothing product link from Zara, H&M, Nike, Adidas, Uniqlo, or Levi's. FITLY calculates your exact size based on verified garment specifications.",
};

export default async function FindMySizePage() {
  let isAuthenticated = false;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      isAuthenticated = Boolean(user);
    } catch {
      // Demo fallback
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF8F5] py-12 px-4 sm:px-6 lg:px-8">
      <FindMySizeView isAuthenticated={isAuthenticated} />
    </main>
  );
}

