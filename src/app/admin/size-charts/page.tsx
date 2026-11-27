import React from "react";
import { listSizeChartSubmissionsAction } from "@/app/actions/aiBrandActions";
import { AdminSizeChartReviewView } from "@/components/admin/AdminSizeChartReviewView";

export const metadata = {
  title: "AI Size Chart Review — FITLY Admin",
};

export default async function AdminSizeChartsPage() {
  const submissions = await listSizeChartSubmissionsAction();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <AdminSizeChartReviewView initialSubmissions={submissions} />
    </div>
  );
}
