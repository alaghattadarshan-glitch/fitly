import React from "react";
import { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/clerk";
import { listAuthenticityHistoryAction } from "@/app/actions/authenticityActions";
import { AuthenticityHubView } from "@/components/authenticity/AuthenticityHubView";

export const metadata: Metadata = {
  title: "FITLY Authenticity Intelligence — Before You Buy, Verify What You Buy",
  description:
    "Compare Indian marketplace listings (Amazon India, Flipkart, Myntra, AJIO) with official brand catalogues and seller authorization records.",
};

export default async function AuthenticityPage() {
  const user = await getCurrentUser();
  const history = await listAuthenticityHistoryAction();

  return <AuthenticityHubView initialHistory={history} isAuthenticated={Boolean(user)} />;
}
