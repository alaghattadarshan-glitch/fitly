import React from "react";
import { listAdminAuthenticityQueueAction } from "@/app/actions/authenticityActions";
import { AdminAuthenticityReviewView } from "@/components/admin/AdminAuthenticityReviewView";

export const metadata = {
  title: "Authenticity Review — FITLY Admin",
};

export default async function AdminAuthenticityPage() {
  const investigations = await listAdminAuthenticityQueueAction();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <AdminAuthenticityReviewView initialInvestigations={investigations} />
    </div>
  );
}
