"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Globe2,
  User,
  AlertCircle,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Spain",
  "Italy",
  "Japan",
  "Sweden",
  "India",
  "Other",
];

const SHOPPING_OPTIONS = [
  { id: "menswear", label: "Men's Clothing", desc: "Suits, shirts, trousers, knitwear" },
  { id: "womenswear", label: "Women's Clothing", desc: "Dresses, tailoring, tops, skirts" },
  { id: "unisex", label: "Unisex & Athleisure", desc: "Hoodies, track jackets, relaxed silhouettes" },
];

const FIT_OPTIONS = [
  {
    id: "slim",
    name: "Slim Fit",
    feel: "Contoured & Tailored",
    description: "Close to the body with minimal fabric drape (+1.5cm ease).",
  },
  {
    id: "regular",
    name: "Regular Fit",
    feel: "Classic Everyday Standard",
    description: "Natural movement ease with clean shoulder drape (+3.5cm ease).",
  },
  {
    id: "relaxed",
    name: "Relaxed Fit",
    feel: "Casual & Contemporary",
    description: "Loose through chest and waist without appearing sloppy (+5cm ease).",
  },
  {
    id: "oversized",
    name: "Oversized Fit",
    feel: "Runway Architectural",
    description: "Generous dropped shoulders and boxy streetwear volume (+8cm ease).",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form State
  const [firstName, setFirstName] = useState("");
  const [genderPreference, setGenderPreference] = useState<"menswear" | "womenswear" | "unisex" | null>(null);
  const [country, setCountry] = useState("United States");
  const [measurementUnit, setMeasurementUnit] = useState<"cm" | "in">("cm");
  const [shoppingPreferences, setShoppingPreferences] = useState<string[]>(["menswear"]);
  const [fitPreferences, setFitPreferences] = useState<string[]>(["regular"]);

  const configured = isSupabaseConfigured();

  // Load existing profile if user is resuming incomplete onboarding
  useEffect(() => {
    async function loadExisting() {
      if (!configured) return;
      setLoading(true);
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

          if (profile) {
            if (profile.full_name) {
              setFirstName(profile.full_name.split(" ")[0]);
            }
            if (profile.gender_preference) {
              setGenderPreference(profile.gender_preference);
            }
            if (profile.country) {
              setCountry(profile.country);
            }
            if (profile.measurement_unit) {
              setMeasurementUnit(profile.measurement_unit);
            }
            if (profile.shopping_preferences && profile.shopping_preferences.length > 0) {
              setShoppingPreferences(profile.shopping_preferences);
            }
            if (profile.fit_preferences && profile.fit_preferences.length > 0) {
              setFitPreferences(profile.fit_preferences);
            }
            // If already completed, redirect to dashboard
            if (profile.onboarding_completed) {
              router.push("/dashboard");
            }
          }
        }
      } catch (err) {
        console.error("Error loading onboarding state:", err);
      } finally {
        setLoading(false);
      }
    }

    loadExisting();
  }, [configured, router]);

  const toggleShopping = (id: string) => {
    if (shoppingPreferences.includes(id)) {
      if (shoppingPreferences.length > 1) {
        setShoppingPreferences(shoppingPreferences.filter((item) => item !== id));
      }
    } else {
      setShoppingPreferences([...shoppingPreferences, id]);
    }
  };

  const toggleFit = (id: string) => {
    if (fitPreferences.includes(id)) {
      if (fitPreferences.length > 1) {
        setFitPreferences(fitPreferences.filter((item) => item !== id));
      }
    } else {
      setFitPreferences([...fitPreferences, id]);
    }
  };

  const handleNext = () => {
    setErrorMsg(null);
    if (step === 2 && !firstName.trim()) {
      setErrorMsg("Please enter your first name.");
      return;
    }
    if (step === 3 && shoppingPreferences.length === 0) {
      setErrorMsg("Please select at least one clothing category.");
      return;
    }
    if (step === 4 && fitPreferences.length === 0) {
      setErrorMsg("Please select at least one fit preference.");
      return;
    }
    setStep((prev) => (Math.min(prev + 1, 5) as 1 | 2 | 3 | 4 | 5));
  };

  const handleBack = () => {
    setErrorMsg(null);
    setStep((prev) => (Math.max(prev - 1, 1) as 1 | 2 | 3 | 4 | 5));
  };

  const handleCompleteOnboarding = async () => {
    setSaving(true);
    setErrorMsg(null);

    try {
      if (configured) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const { error } = await supabase
            .from("profiles")
            .update({
              full_name: firstName.trim(),
              gender_preference: genderPreference,
              country: country,
              measurement_unit: measurementUnit,
              shopping_preferences: shoppingPreferences,
              fit_preferences: fitPreferences,
              onboarding_completed: true,
            })
            .eq("id", user.id);

          if (error) {
            setErrorMsg(error.message);
            setSaving(false);
            return;
          }
        }
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save onboarding data.";
      setErrorMsg(msg);
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8">
      {/* Top Navbar Header */}
      <div className="max-w-3xl mx-auto w-full flex items-center justify-between pb-8">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-sm bg-[#141413] flex items-center justify-center text-[#FAF8F5] font-serif font-bold text-lg">
            F
          </div>
          <span className="font-serif text-xl tracking-[0.2em] font-bold text-[#141413] uppercase">
            FITLY
          </span>
        </Link>

        {/* Step Indicator */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#888279] uppercase tracking-wider">
            Step {step} of 5
          </span>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <span
                key={s}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  s === step
                    ? "w-8 bg-[#141413]"
                    : s < step
                    ? "w-4 bg-[#888279]"
                    : "w-4 bg-[#E8E3D9]"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Card Viewport */}
      <div className="max-w-2xl mx-auto w-full bg-white p-8 sm:p-12 rounded-3xl border border-[#E8E3D9] shadow-xs space-y-8 animate-in fade-in duration-300">
        {loading && (
          <div className="py-6 text-center text-xs text-[#888279]">
            <div className="w-6 h-6 border-2 border-[#E8E3D9] border-t-[#141413] rounded-full animate-spin mx-auto mb-2" />
            Loading previous onboarding progress...
          </div>
        )}
        {/* Error notice */}
        {errorMsg && (
          <div className="p-3.5 bg-[#FEE2E2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: WELCOME */}
        {step === 1 && (
          <div className="space-y-6 text-center py-4">
            <div className="w-16 h-16 rounded-2xl bg-[#FAF8F5] border border-[#E8E3D9] text-[#967046] flex items-center justify-center mx-auto shadow-2xs">
              <Sparkles className="w-8 h-8" />
            </div>

            <div className="space-y-3">
              <Badge variant="subtle" size="md">
                Welcome to FITLY
              </Badge>
              <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
                Let&apos;s find your perfect fit.
              </h1>
              <p className="text-sm sm:text-base text-[#66615A] max-w-lg mx-auto leading-relaxed">
                In the next two minutes, we will create your universal clothing fit profile. Enter your preferences once and discover your exact clothing size across Zara, H&M, Nike, and hundreds of fashion brands.
              </p>
            </div>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
              <div className="p-4 bg-[#FAF8F5] rounded-xl border border-[#E8E3D9] space-y-1">
                <span className="font-semibold text-xs text-[#141413] block">1. Personal Info</span>
                <p className="text-[11px] text-[#78716C]">Preferred units & country standard</p>
              </div>
              <div className="p-4 bg-[#FAF8F5] rounded-xl border border-[#E8E3D9] space-y-1">
                <span className="font-semibold text-xs text-[#141413] block">2. Category Scope</span>
                <p className="text-[11px] text-[#78716C]">Men&apos;s, women&apos;s, or unisex</p>
              </div>
              <div className="p-4 bg-[#FAF8F5] rounded-xl border border-[#E8E3D9] space-y-1">
                <span className="font-semibold text-xs text-[#141413] block">3. Silhouette Drape</span>
                <p className="text-[11px] text-[#78716C]">Tailored, regular, or relaxed</p>
              </div>
            </div>

            <div className="pt-6">
              <Button onClick={handleNext} variant="primary" size="lg" className="w-full sm:w-auto px-8">
                <span>Begin Profile Setup</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: PERSONAL INFORMATION */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
                Step 2 &bull; Personal Baseline
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
                Tell us a bit about yourself
              </h2>
              <p className="text-xs sm:text-sm text-[#78716C]">
                Non-sensitive preferences to localize your sizing recommendations.
              </p>
            </div>

            <div className="space-y-4 pt-2">
              {/* First Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#48443F]">
                  First Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. Alex"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
                  />
                </div>
              </div>

              {/* Gender Preference for recommendations */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#48443F]">
                  Gender Preference for Clothing (Optional)
                </label>
                <select
                  value={genderPreference || "all"}
                  onChange={(e) =>
                    setGenderPreference(
                      e.target.value === "all"
                        ? null
                        : (e.target.value as "menswear" | "womenswear" | "unisex")
                    )
                  }
                  className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
                >
                  <option value="all">All / No Preference</option>
                  <option value="menswear">Menswear Department</option>
                  <option value="womenswear">Womenswear Department</option>
                  <option value="unisex">Unisex / Gender-Neutral</option>
                </select>
              </div>

              {/* Country */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#48443F]">
                  Country of Residence
                </label>
                <div className="relative">
                  <Globe2 className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Measurement Unit */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-[#48443F]">
                  Preferred Measurement System
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMeasurementUnit("cm")}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      measurementUnit === "cm"
                        ? "bg-[#141413] text-white border-[#141413] shadow-xs"
                        : "bg-[#FAF8F5] text-[#141413] border-[#E8E3D9] hover:border-[#141413]"
                    }`}
                  >
                    <span className="text-xs font-bold block">Metric System</span>
                    <span className={`text-[11px] ${measurementUnit === "cm" ? "text-[#D8D2C4]" : "text-[#78716C]"}`}>
                      Centimeters (cm)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMeasurementUnit("in")}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      measurementUnit === "in"
                        ? "bg-[#141413] text-white border-[#141413] shadow-xs"
                        : "bg-[#FAF8F5] text-[#141413] border-[#E8E3D9] hover:border-[#141413]"
                    }`}
                  >
                    <span className="text-xs font-bold block">Imperial System</span>
                    <span className={`text-[11px] ${measurementUnit === "in" ? "text-[#D8D2C4]" : "text-[#78716C]"}`}>
                      Inches (in)
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-[#F0ECE4]">
              <Button onClick={handleBack} variant="outline" size="sm">
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                Back
              </Button>
              <Button onClick={handleNext} variant="primary" size="sm">
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: SHOPPING PREFERENCES */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
                Step 3 &bull; Wardrobe Scope
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
                Which clothing do you shop for?
              </h2>
              <p className="text-xs sm:text-sm text-[#78716C]">
                Select all that apply. FITLY will calibrate size charts across each selected category.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {SHOPPING_OPTIONS.map((opt) => {
                const isSelected = shoppingPreferences.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleShopping(opt.id)}
                    className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? "bg-[#141413] text-white border-[#141413] shadow-xs"
                        : "bg-[#FAF8F5] text-[#141413] border-[#E8E3D9] hover:border-[#141413]"
                    }`}
                  >
                    <div>
                      <span className="text-sm font-semibold block">{opt.label}</span>
                      <span className={`text-xs ${isSelected ? "text-[#D8D2C4]" : "text-[#78716C]"}`}>
                        {opt.desc}
                      </span>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        isSelected
                          ? "bg-white text-[#141413]"
                          : "border border-[#D8D2C4] text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-[#F0ECE4]">
              <Button onClick={handleBack} variant="outline" size="sm">
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                Back
              </Button>
              <Button onClick={handleNext} variant="primary" size="sm">
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 4: FIT PREFERENCES */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
                Step 4 &bull; Silhouette & Drape
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
                How do you prefer your clothes to fit?
              </h2>
              <p className="text-xs sm:text-sm text-[#78716C]">
                Select your preferred drape aesthetics. You can choose multiple styles.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {FIT_OPTIONS.map((opt) => {
                const isSelected = fitPreferences.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleFit(opt.id)}
                    className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? "bg-[#141413] text-white border-[#141413] shadow-xs"
                        : "bg-[#FAF8F5] text-[#141413] border-[#E8E3D9] hover:border-[#141413]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold">{opt.name}</span>
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center ${
                            isSelected
                              ? "bg-white text-[#141413]"
                              : "border border-[#D8D2C4] text-transparent"
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      </div>
                      <span className={`text-[11px] font-medium block mt-0.5 ${isSelected ? "text-[#E8E3D9]" : "text-[#967046]"}`}>
                        {opt.feel}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-2 leading-relaxed ${isSelected ? "text-[#A8A29E]" : "text-[#78716C]"}`}>
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-[#F0ECE4]">
              <Button onClick={handleBack} variant="outline" size="sm">
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                Back
              </Button>
              <Button onClick={handleNext} variant="primary" size="sm">
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 5: COMPLETION */}
        {step === 5 && (
          <div className="space-y-6 text-center py-4">
            <div className="w-16 h-16 rounded-2xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center mx-auto shadow-2xs">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-3">
              <Badge variant="subtle" size="md">
                Onboarding Complete
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
                Your FITLY journey starts here.
              </h2>
              <p className="text-sm sm:text-base text-[#66615A] max-w-lg mx-auto leading-relaxed">
                Welcome, {firstName || "Friend"}! Your universal fit preferences are saved. Your dashboard is ready to track brand matches, silhouette calibrations, and sizing certainty.
              </p>
            </div>

            {/* Summary Pill Box */}
            <div className="p-4 bg-[#FAF8F5] rounded-2xl border border-[#E8E3D9] text-left text-xs text-[#57534E] space-y-2 max-w-md mx-auto">
              <div className="flex justify-between border-b border-[#E8E3D9]/60 pb-1.5">
                <span className="text-[#888279]">Country / Standards:</span>
                <span className="font-semibold text-[#141413]">{country} ({measurementUnit.toUpperCase()})</span>
              </div>
              <div className="flex justify-between border-b border-[#E8E3D9]/60 pb-1.5">
                <span className="text-[#888279]">Categories:</span>
                <span className="font-semibold text-[#141413] capitalize">{shoppingPreferences.join(", ")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888279]">Drape Silhouette:</span>
                <span className="font-semibold text-[#141413] capitalize">{fitPreferences.join(", ")}</span>
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button onClick={handleBack} variant="outline" size="sm">
                Adjust Preferences
              </Button>
              <Button
                onClick={handleCompleteOnboarding}
                variant="primary"
                size="md"
                disabled={saving}
                className="px-8"
              >
                {saving ? "Saving Profile..." : "Build My Body Profile"}
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Info Strip */}
      <div className="max-w-3xl mx-auto w-full text-center text-xs text-[#888279] pt-8">
        <span>FITLY Universal Sizing Architecture &bull; Biometric Privacy Guaranteed</span>
      </div>
    </div>
  );
}
