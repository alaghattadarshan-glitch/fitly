import React from "react";
import { Metadata } from "next";
import { listWardrobeItemsAction } from "@/app/actions/wardrobeActions";
import { FitWardrobeView } from "@/components/profile/FitWardrobeView";

export const metadata: Metadata = {
  title: "My Fit Wardrobe — FITLY",
  description: "Track garments you own, purchased sizes, and fit feedback across brands.",
};

export default async function MyFitWardrobePage() {
  const { items, isAuthenticated } = await listWardrobeItemsAction();
  return <FitWardrobeView initialItems={items} isAuthenticated={isAuthenticated} />;
}
