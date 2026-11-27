import React from "react";
import { listSizeChartSubmissionsAction } from "@/app/actions/aiBrandActions";
import { BrandSizeChartManager } from "@/components/brand/BrandSizeChartManager";

export const metadata = {
  title: "Size Chart Management — FITLY Brand Portal",
};

export default async function BrandSizeChartsPage() {
  const submissions = await listSizeChartSubmissionsAction();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <BrandSizeChartManager initialSubmissions={submissions} />
    </div>
  );
}
