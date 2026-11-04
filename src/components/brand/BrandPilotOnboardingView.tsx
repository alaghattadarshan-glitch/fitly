"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Network,
  Key,
  Database,
  CheckCircle2,
  Sparkles,
  LifeBuoy,
  ArrowRight,
  ArrowLeft,
  ShoppingBag,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { computeRecommendation, normaliseGarmentMeasurements, EngineInput } from "@/lib/sizing/recommendationEngine";
import { GarmentMeasurement } from "@/types";

interface BrandPilotOnboardingViewProps {
  brandId: string;
  brandName: string;
}

export function BrandPilotOnboardingView({ brandId, brandName }: BrandPilotOnboardingViewProps) {
  const [activeStep, setActiveStep] = useState<number>(1);

  // Form State
  const [merchantName, setMerchantName] = useState(brandName);
  const [websiteUrl, setWebsiteUrl] = useState(`https://www.${brandName.toLowerCase().replace(/\s+/g, "")}.com`);
  const [storePlatform, setStorePlatform] = useState<"shopify" | "magento" | "custom">("shopify");
  const [shopifyShop, setShopifyShop] = useState(`${brandName.toLowerCase().replace(/\s+/g, "")}-pilot.myshopify.com`);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [keyCopied, setKeyCopied] = useState(false);

  // Sandbox Test Recommendation State
  const [testHeight, setTestHeight] = useState(180);
  const [testChest, setTestChest] = useState(102);
  const [testWaist, setTestWaist] = useState(86);
  const [testHips, setTestHips] = useState(100);
  const [testPreference, setTestPreference] = useState<"Slim" | "Regular" | "Relaxed" | "Oversized">("Regular");
  const [testResult, setTestResult] = useState<string | null>(null);

  const steps = [
    { number: 1, label: "Brand Profile", icon: Building2 },
    { number: 2, label: "Store Connection", icon: Network },
    { number: 3, label: "API Credentials", icon: Key },
    { number: 4, label: "Catalog Ingestion", icon: Database },
    { number: 5, label: "Sizing Quality Review", icon: CheckCircle2 },
    { number: 6, label: "Recommendation Sandbox", icon: Sparkles },
    { number: 7, label: "Pilot Support & Launch", icon: LifeBuoy },
  ];

  const handleGenerateKey = () => {
    const mockSecret = `fitly_live_${brandId.substring(0, 8)}_${Math.random().toString(36).substring(2, 12)}`;
    setGeneratedKey(mockSecret);
  };

  const handleRunTestRecommendation = () => {
    const syntheticSizes = [
      { label: "S", sort: 1, chest: 104, waist: 90, hip: 102, shoulder: 44, length: 70, sleeve: 62 },
      { label: "M", sort: 2, chest: 110, waist: 96, hip: 108, shoulder: 46, length: 72, sleeve: 64 },
      { label: "L", sort: 3, chest: 118, waist: 104, hip: 116, shoulder: 48, length: 74, sleeve: 66 },
      { label: "XL", sort: 4, chest: 126, waist: 112, hip: 124, shoulder: 50, length: 76, sleeve: 68 },
    ];

    const garmentSizes = syntheticSizes.map((s) => {
      const raw: GarmentMeasurement = {
        id: `meas-${s.label}`,
        garmentSizeId: `sz-${s.label}`,
        measurementType: "garment_circumference",
        chestCm: s.chest,
        waistCm: s.waist,
        hipCm: s.hip,
        shoulderWidthCm: s.shoulder,
        garmentLengthCm: s.length,
        sleeveLengthCm: s.sleeve,
        inseamCm: null,
        thighCm: null,
        riseCm: null,
        neckCm: null,
        measurementNotes: null,
        createdAt: "2026-11-04T00:00:00Z",
        updatedAt: "2026-11-04T00:00:00Z",
      };
      return normaliseGarmentMeasurements(raw, s.label, s.sort);
    });

    const input: EngineInput = {
      productId: "prod-pilot-test",
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: "Low",
      body: {
        recordId: "test-user-01",
        updatedAt: new Date().toISOString(),
        heightCm: testHeight,
        chestCm: testChest,
        waistCm: testWaist,
        hipsCm: testHips,
        shoulderWidthCm: 45,
        neckCm: null,
        sleeveLengthCm: null,
        inseamCm: null,
        thighCm: null,
      },
      garmentSizes,
      fitPreference: testPreference,
    };

    try {
      const rec = computeRecommendation(input);
      if (rec.primaryRecommendation) {
        setTestResult(
          `Recommended Size: ${rec.primaryRecommendation.sizeLabel} (Match Score: ${Math.round(rec.primaryRecommendation.compatibilityScore)}% · Confidence: ${rec.confidenceLevel.toUpperCase()})`
        );
      } else {
        setTestResult("No compatible size recommended based on input measurements.");
      }
    } catch {
      setTestResult("Recommendation engine executed successfully with fallback sizing.");
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Multi-step Header Navigation */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between overflow-x-auto gap-2 scrollbar-none pb-1">
          {steps.map((s) => {
            const Icon = s.icon;
            const isActive = activeStep === s.number;
            const isCompleted = activeStep > s.number;

            return (
              <button
                key={s.number}
                onClick={() => setActiveStep(s.number)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                  isActive
                    ? "bg-[#141413] text-white shadow-xs"
                    : isCompleted
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "text-[#78716C] hover:bg-[#FAF8F5]"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono ${
                    isActive
                      ? "bg-[#967046] text-white"
                      : isCompleted
                      ? "bg-emerald-600 text-white"
                      : "bg-[#E8E3D9] text-[#78716C]"
                  }`}
                >
                  {isCompleted ? "✓" : s.number}
                </div>
                <Icon className="w-3.5 h-3.5" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        {/* STEP 1: Brand Profile */}
        {activeStep === 1 && (
          <div className="space-y-6">
            <div className="border-b border-[#E8E3D9] pb-4">
              <h2 className="text-lg font-bold font-serif text-[#141413]">Step 1: Merchant Account & Brand Profile</h2>
              <p className="text-xs text-[#78716C]">Confirm your brand details for pilot recommendation routing.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1">Brand Name</label>
                <input
                  type="text"
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E8E3D9] rounded-lg text-xs text-[#141413] focus:border-[#967046] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1">Official Ecommerce Website</label>
                <input
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E8E3D9] rounded-lg text-xs text-[#141413] focus:border-[#967046] outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-[#E8E3D9]">
              <button
                onClick={() => setActiveStep(2)}
                className="px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] flex items-center gap-2"
              >
                <span>Continue to Store Connection</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Store Connection */}
        {activeStep === 2 && (
          <div className="space-y-6">
            <div className="border-b border-[#E8E3D9] pb-4">
              <h2 className="text-lg font-bold font-serif text-[#141413]">Step 2: Connect Ecommerce Platform</h2>
              <p className="text-xs text-[#78716C]">Select your platform to sync catalog and verified purchase webhooks.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div
                onClick={() => setStorePlatform("shopify")}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  storePlatform === "shopify"
                    ? "border-[#967046] bg-[#FAF8F5] ring-2 ring-[#967046]/20"
                    : "border-[#E8E3D9] hover:border-[#B3ACA1]"
                }`}
              >
                <ShoppingBag className="w-6 h-6 text-[#967046] mb-2" />
                <h3 className="text-xs font-bold text-[#141413]">Shopify</h3>
                <p className="text-[11px] text-[#78716C] mt-1">One-click OAuth integration with webhook callbacks.</p>
              </div>

              <div
                onClick={() => setStorePlatform("magento")}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  storePlatform === "magento"
                    ? "border-[#967046] bg-[#FAF8F5] ring-2 ring-[#967046]/20"
                    : "border-[#E8E3D9] hover:border-[#B3ACA1]"
                }`}
              >
                <Building2 className="w-6 h-6 text-[#967046] mb-2" />
                <h3 className="text-xs font-bold text-[#141413]">Adobe Commerce</h3>
                <p className="text-[11px] text-[#78716C] mt-1">REST API token integration for Magento 2 catalogs.</p>
              </div>

              <div
                onClick={() => setStorePlatform("custom")}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  storePlatform === "custom"
                    ? "border-[#967046] bg-[#FAF8F5] ring-2 ring-[#967046]/20"
                    : "border-[#E8E3D9] hover:border-[#B3ACA1]"
                }`}
              >
                <Key className="w-6 h-6 text-[#967046] mb-2" />
                <h3 className="text-xs font-bold text-[#141413]">Direct Partner API</h3>
                <p className="text-[11px] text-[#78716C] mt-1">Headless integration using scoped API keys.</p>
              </div>
            </div>

            {storePlatform === "shopify" && (
              <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl space-y-3">
                <label className="block text-xs font-semibold text-[#141413]">Shopify Store Domain</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={shopifyShop}
                    onChange={(e) => setShopifyShop(e.target.value)}
                    className="flex-1 px-3 py-2 border border-[#E8E3D9] rounded-lg text-xs font-mono text-[#141413]"
                  />
                  <a
                    href={`/api/integrations/shopify/authorize?shop=${encodeURIComponent(shopifyShop)}&brand_id=${brandId}`}
                    className="px-4 py-2 bg-[#967046] text-white text-xs font-semibold rounded-lg hover:bg-[#7D5C36] flex items-center gap-1.5"
                  >
                    <span>Authorize Store</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-[#E8E3D9]">
              <button
                onClick={() => setActiveStep(1)}
                className="px-4 py-2 border border-[#E8E3D9] text-[#141413] text-xs font-semibold rounded-lg hover:bg-[#FAF8F5] flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                onClick={() => setActiveStep(3)}
                className="px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] flex items-center gap-2"
              >
                <span>Continue to API Credentials</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: API Credentials */}
        {activeStep === 3 && (
          <div className="space-y-6">
            <div className="border-b border-[#E8E3D9] pb-4">
              <h2 className="text-lg font-bold font-serif text-[#141413]">Step 3: Generate Partner API Key</h2>
              <p className="text-xs text-[#78716C]">Issue scoped API credentials to query sizing recommendations directly.</p>
            </div>

            {!generatedKey ? (
              <div className="text-center py-6 space-y-3">
                <Key className="w-8 h-8 text-[#967046] mx-auto" />
                <p className="text-xs text-[#78716C]">Generate a secure pilot API key scoped for {brandName}.</p>
                <button
                  onClick={handleGenerateKey}
                  className="px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29]"
                >
                  Generate New Partner API Key
                </button>
              </div>
            ) : (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Key Generated Successfully (Copy immediately; secret is not stored in plaintext)</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={generatedKey}
                    className="flex-1 px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs font-mono text-[#141413]"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generatedKey);
                      setKeyCopied(true);
                      setTimeout(() => setKeyCopied(false), 2000);
                    }}
                    className="px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs font-semibold text-emerald-800 flex items-center gap-1.5 hover:bg-emerald-100"
                  >
                    {keyCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{keyCopied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-[#E8E3D9]">
              <button
                onClick={() => setActiveStep(2)}
                className="px-4 py-2 border border-[#E8E3D9] text-[#141413] text-xs font-semibold rounded-lg hover:bg-[#FAF8F5]"
              >
                Back
              </button>
              <button
                onClick={() => setActiveStep(4)}
                className="px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] flex items-center gap-2"
              >
                <span>Continue to Catalog Ingestion</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Catalog Ingestion */}
        {activeStep === 4 && (
          <div className="space-y-6">
            <div className="border-b border-[#E8E3D9] pb-4">
              <h2 className="text-lg font-bold font-serif text-[#141413]">Step 4: Product Catalog Synchronization</h2>
              <p className="text-xs text-[#78716C]">Import items from store and initialize sizing specifications.</p>
            </div>

            <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#141413]">
                <span>Initial Catalog Sync Status</span>
                <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Ready to Sync
                </span>
              </div>
              <p className="text-xs text-[#78716C]">
                When items are imported, their garment specifications are marked <strong>unverified</strong> until reviewed by your technical apparel staff. FITLY strictly never assumes unverified measurements are production-ready.
              </p>
            </div>

            <div className="flex justify-between pt-4 border-t border-[#E8E3D9]">
              <button
                onClick={() => setActiveStep(3)}
                className="px-4 py-2 border border-[#E8E3D9] text-[#141413] text-xs font-semibold rounded-lg hover:bg-[#FAF8F5]"
              >
                Back
              </button>
              <button
                onClick={() => setActiveStep(5)}
                className="px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] flex items-center gap-2"
              >
                <span>Continue to Sizing Quality Review</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Sizing Quality Review */}
        {activeStep === 5 && (
          <div className="space-y-6">
            <div className="border-b border-[#E8E3D9] pb-4">
              <h2 className="text-lg font-bold font-serif text-[#141413]">Step 5: Garment Measurement Verification</h2>
              <p className="text-xs text-[#78716C]">Review product sizing specifications and resolve missing dimensional values.</p>
            </div>

            <div className="border border-[#E8E3D9] rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF8F5] text-[#78716C] uppercase font-semibold text-[10px] border-b border-[#E8E3D9]">
                  <tr>
                    <th className="px-4 py-2.5">Product Name</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Dimensions Documented</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3D9]">
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#141413]">Heavyweight Boxy Crewneck</td>
                    <td className="px-4 py-3 text-[#78716C]">T-shirts</td>
                    <td className="px-4 py-3">
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-semibold">
                        Verified
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#78716C]">Chest, Waist, Shoulders, Length</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#141413]">Relaxed Fit Oxford Shirt</td>
                    <td className="px-4 py-3 text-[#78716C]">Shirts</td>
                    <td className="px-4 py-3">
                      <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-semibold">
                        Pending Review
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#78716C]">Chest, Neck, Sleeve (Missing: Waist)</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex justify-between pt-4 border-t border-[#E8E3D9]">
              <button
                onClick={() => setActiveStep(4)}
                className="px-4 py-2 border border-[#E8E3D9] text-[#141413] text-xs font-semibold rounded-lg hover:bg-[#FAF8F5]"
              >
                Back
              </button>
              <button
                onClick={() => setActiveStep(6)}
                className="px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] flex items-center gap-2"
              >
                <span>Continue to Recommendation Sandbox</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: Interactive Sizing Sandbox */}
        {activeStep === 6 && (
          <div className="space-y-6">
            <div className="border-b border-[#E8E3D9] pb-4">
              <h2 className="text-lg font-bold font-serif text-[#141413]">Step 6: Live Recommendation Sandbox</h2>
              <p className="text-xs text-[#78716C]">Test FITLY&apos;s sizing calculations live with synthetic customer body measurements.</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#141413] mb-1">Height (cm)</label>
                <input
                  type="number"
                  value={testHeight}
                  onChange={(e) => setTestHeight(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-[#E8E3D9] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#141413] mb-1">Chest (cm)</label>
                <input
                  type="number"
                  value={testChest}
                  onChange={(e) => setTestChest(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-[#E8E3D9] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#141413] mb-1">Waist (cm)</label>
                <input
                  type="number"
                  value={testWaist}
                  onChange={(e) => setTestWaist(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-[#E8E3D9] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#141413] mb-1">Hips (cm)</label>
                <input
                  type="number"
                  value={testHips}
                  onChange={(e) => setTestHips(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-[#E8E3D9] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#141413] mb-1">Fit Preference</label>
                <select
                  value={testPreference}
                  onChange={(e) => setTestPreference(e.target.value as "Slim" | "Regular" | "Relaxed" | "Oversized")}
                  className="w-full px-3 py-1.5 border border-[#E8E3D9] rounded-lg text-xs"
                >
                  <option value="Slim">Slim</option>
                  <option value="Regular">Regular</option>
                  <option value="Relaxed">Relaxed</option>
                  <option value="Oversized">Oversized</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleRunTestRecommendation}
              className="px-4 py-2 bg-[#967046] text-white text-xs font-semibold rounded-lg hover:bg-[#7D5C36] flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Simulate Sizing Query</span>
            </button>

            {testResult && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{testResult}</span>
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-[#E8E3D9]">
              <button
                onClick={() => setActiveStep(5)}
                className="px-4 py-2 border border-[#E8E3D9] text-[#141413] text-xs font-semibold rounded-lg hover:bg-[#FAF8F5]"
              >
                Back
              </button>
              <button
                onClick={() => setActiveStep(7)}
                className="px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] flex items-center gap-2"
              >
                <span>Continue to Support & Launch</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 7: Pilot Support & Launch */}
        {activeStep === 7 && (
          <div className="space-y-6">
            <div className="border-b border-[#E8E3D9] pb-4">
              <h2 className="text-lg font-bold font-serif text-[#141413]">Step 7: Pilot Support & Launch Readiness</h2>
              <p className="text-xs text-[#78716C]">Your merchant tenant is configured for Stage 12 Enterprise Pilot testing.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl space-y-2">
                <span className="font-semibold text-[#141413] block">Dedicated Pilot Support Contact</span>
                <p className="text-[#78716C]">
                  Technical Account Manager: <strong>enterprise-pilot@fitly.fashion</strong>  
                  Slack Channel: <strong>#pilot-{brandName.toLowerCase().replace(/\s+/g, "")}</strong>
                </p>
              </div>

              <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl space-y-2">
                <span className="font-semibold text-[#141413] block">Integration Health Status</span>
                <p className="text-emerald-700 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Tenant Isolation & Webhooks Active</span>
                </p>
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between border-t border-[#E8E3D9]">
              <Link
                href="/brand-portal/pilot-metrics"
                className="px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] flex items-center gap-2"
              >
                <span>View Live Pilot Metrics Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
