"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  User,
  Shield,
  Lock,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Save,
  KeyRound,
  Eye,
  EyeOff,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { validatePassword } from "@/lib/utils";
import { signOutAction } from "@/app/actions/auth";
import { exportUserDataAction, deleteUserAccountAction } from "@/app/actions/privacyActions";
import { Download, Trash2 } from "lucide-react";

const SHOPPING_OPTIONS = [
  { id: "menswear", label: "Men's Clothing" },
  { id: "womenswear", label: "Women's Clothing" },
  { id: "unisex", label: "Unisex & Athleisure" },
];

const FIT_OPTIONS = [
  { id: "slim", label: "Slim Fit" },
  { id: "regular", label: "Regular Fit" },
  { id: "relaxed", label: "Relaxed Fit" },
  { id: "oversized", label: "Oversized Fit" },
];

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Profile data
  const [userId, setUserId] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [fullName, setFullName] = useState("");
  const [genderPreference, setGenderPreference] = useState<"menswear" | "womenswear" | "unisex" | null>(null);
  const [country, setCountry] = useState("United States");
  const [measurementUnit, setMeasurementUnit] = useState<"cm" | "in">("cm");
  const [shoppingPreferences, setShoppingPreferences] = useState<string[]>([]);
  const [fitPreferences, setFitPreferences] = useState<string[]>([]);
  const [createdAt, setCreatedAt] = useState<string>("");

  // Password fields
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Feedback states
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Privacy & GDPR states
  const [exporting, setExporting] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [privacyMessage, setPrivacyMessage] = useState<string | null>(null);

  const handleExportData = async () => {
    setExporting(true);
    setPrivacyMessage(null);
    try {
      const res = await exportUserDataAction();
      if (res.success && res.data) {
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `fitly_personal_data_export_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setPrivacyMessage("Personal data export downloaded successfully.");
      } else {
        setPrivacyMessage(res.error || "Failed to export data.");
      }
    } finally {
      setExporting(false);
    }
  };

  const router = useRouter();

  const handleDeleteAccount = async () => {
    if (deleteConfirmation.trim().toUpperCase() !== "DELETE MY DATA") return;
    setDeletingAccount(true);
    try {
      const res = await deleteUserAccountAction(deleteConfirmation);
      if (res.success) {
        router.push("/");
      } else {
        setPrivacyMessage(res.error || "Account deletion failed.");
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const configured = isSupabaseConfigured();
  const passwordCheck = validatePassword(newPassword);

  useEffect(() => {
    async function fetchAccountData() {
      if (!configured) {
        // Mock fallback for preview
        setFullName("Alex Morgan");
        setEmail("alex@example.com");
        setUserId("usr_fitly_mock_stage2");
        setCountry("United States");
        setMeasurementUnit("cm");
        setShoppingPreferences(["menswear"]);
        setFitPreferences(["regular", "tailored"]);
        setCreatedAt("2026-11-02");
        setLoading(false);
        return;
      }

      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          setUserId(user.id);
          setEmail(user.email || "");
          setCreatedAt(new Date(user.created_at).toLocaleDateString());

          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

          if (profile) {
            setFullName(profile.full_name || "");
            setGenderPreference(profile.gender_preference);
            setCountry(profile.country || "United States");
            setMeasurementUnit(profile.measurement_unit || "cm");
            setShoppingPreferences(profile.shopping_preferences || []);
            setFitPreferences(profile.fit_preferences || []);
          }
        }
      } catch (err) {
        console.error("Error loading account data:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchAccountData();
  }, [configured]);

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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    if (!fullName.trim()) {
      setProfileError("Full name cannot be blank.");
      return;
    }

    setSavingProfile(true);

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
              full_name: fullName.trim(),
              gender_preference: genderPreference,
              country: country,
              measurement_unit: measurementUnit,
              shopping_preferences: shoppingPreferences,
              fit_preferences: fitPreferences,
            })
            .eq("id", user.id);

          if (error) {
            setProfileError(error.message);
            setSavingProfile(false);
            return;
          }
        }
      }

      setProfileSuccess("Account preferences saved successfully.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update profile.";
      setProfileError(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!passwordCheck.isValid) {
      setPasswordError("Password does not meet the security requirements.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    if (!configured) {
      setPasswordError("Supabase credentials not configured in .env.local.");
      return;
    }

    setSavingPassword(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setPasswordError(error.message);
      } else {
        setPasswordSuccess("Password changed successfully.");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to change password.";
      setPasswordError(msg);
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#E8E3D9] border-t-[#141413] animate-spin mx-auto mb-3" />
        <span className="text-xs text-[#78716C]">Loading account settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-10 max-w-4xl mx-auto">
      {/* Title */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
          Account & Silhouette Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#78716C]">
          Manage your personal details, regional standards, and security credentials.
        </p>
      </div>

      {/* 1. Account Summary Card */}
      <div className="bg-white p-6 sm:p-7 rounded-2xl border border-[#E8E3D9] shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[#E8E3D9]">
          <Shield className="w-4 h-4 text-[#967046]" />
          <h2 className="text-base font-serif font-bold text-[#141413]">
            Account Credentials
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div className="bg-[#FAF8F5] p-3.5 rounded-xl border border-[#E8E3D9] space-y-1">
            <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
              Verified Email
            </span>
            <span className="font-semibold text-[#141413] block truncate">
              {email || "N/A"}
            </span>
            <span className="text-[10px] text-[#2E7D32] flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3 h-3" /> Confirmed
            </span>
          </div>

          <div className="bg-[#FAF8F5] p-3.5 rounded-xl border border-[#E8E3D9] space-y-1">
            <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
              User ID
            </span>
            <span className="font-semibold text-[#141413] block truncate font-mono text-[10px]">
              {userId || "usr_fitly_active"}
            </span>
            <span className="text-[10px] text-[#78716C]">
              Unique Identity
            </span>
          </div>

          <div className="bg-[#FAF8F5] p-3.5 rounded-xl border border-[#E8E3D9] space-y-1">
            <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
              Member Since
            </span>
            <span className="font-semibold text-[#141413] block">
              {createdAt || "Today"}
            </span>
            <span className="text-[10px] text-[#78716C]">
              Universal Member
            </span>
          </div>

          <div className="bg-[#FAF8F5] p-3.5 rounded-xl border border-[#E8E3D9] space-y-1">
            <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
              Biometric Vault
            </span>
            <span className="font-semibold text-[#141413] block">
              AES-256 Encrypted
            </span>
            <span className="text-[10px] text-[#2E7D32]">
              Private Storage
            </span>
          </div>
        </div>
      </div>

      {/* 2. Personal Information & Sizing Preferences Form */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E8E3D9] shadow-xs space-y-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#E8E3D9]">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#967046]" />
            <h2 className="text-lg font-serif font-bold text-[#141413]">
              Personal & Fit Preferences
            </h2>
          </div>
          <Badge variant="subtle" size="sm">
            Saved to Supabase
          </Badge>
        </div>

        {profileSuccess && (
          <div className="p-3 bg-[#E8F5E9] border border-[#C8E6C9] rounded-lg text-xs text-[#2E7D32] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        {profileError && (
          <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] rounded-lg text-xs text-[#B91C1C] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#48443F]">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#48443F]">
              Department Preference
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
              <option value="menswear">Menswear</option>
              <option value="womenswear">Womenswear</option>
              <option value="unisex">Unisex / Athleisure</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#48443F]">
              Country of Residence
            </label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#48443F]">
              Measurement System
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMeasurementUnit("cm")}
                className={`py-2 px-3 text-xs rounded-lg font-medium border text-center transition-all cursor-pointer ${
                  measurementUnit === "cm"
                    ? "bg-[#141413] text-white border-[#141413]"
                    : "bg-[#FAF8F5] text-[#57534E] border-[#E8E3D9]"
                }`}
              >
                Metric (cm)
              </button>
              <button
                type="button"
                onClick={() => setMeasurementUnit("in")}
                className={`py-2 px-3 text-xs rounded-lg font-medium border text-center transition-all cursor-pointer ${
                  measurementUnit === "in"
                    ? "bg-[#141413] text-white border-[#141413]"
                    : "bg-[#FAF8F5] text-[#57534E] border-[#E8E3D9]"
                }`}
              >
                Imperial (in)
              </button>
            </div>
          </div>
        </div>

        {/* Shopping Preferences pills */}
        <div className="space-y-2 pt-2">
          <label className="text-xs font-semibold text-[#48443F] block">
            Shopping Categories
          </label>
          <div className="flex flex-wrap gap-2">
            {SHOPPING_OPTIONS.map((opt) => {
              const isSelected = shoppingPreferences.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleShopping(opt.id)}
                  className={`px-3 py-1.5 text-xs rounded-lg border font-medium transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#141413] text-white border-[#141413]"
                      : "bg-[#FAF8F5] text-[#57534E] border-[#E8E3D9] hover:border-[#141413]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Fit Preferences pills */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#48443F] block">
            Drape & Fit Tendency
          </label>
          <div className="flex flex-wrap gap-2">
            {FIT_OPTIONS.map((opt) => {
              const isSelected = fitPreferences.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleFit(opt.id)}
                  className={`px-3 py-1.5 text-xs rounded-lg border font-medium transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#141413] text-white border-[#141413]"
                      : "bg-[#FAF8F5] text-[#57534E] border-[#E8E3D9] hover:border-[#141413]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#F0ECE4] flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={savingProfile}
          >
            <Save className="w-3.5 h-3.5 mr-1" />
            {savingProfile ? "Saving changes..." : "Save Preferences"}
          </Button>
        </div>
      </form>

      {/* 3. Security & Password Update Form */}
      <form
        onSubmit={handleUpdatePassword}
        className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E8E3D9] shadow-xs space-y-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#E8E3D9]">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#967046]" />
            <h2 className="text-lg font-serif font-bold text-[#141413]">
              Security & Password
            </h2>
          </div>
          <span className="text-xs text-[#78716C]">
            Direct Supabase Auth flow
          </span>
        </div>

        {passwordSuccess && (
          <div className="p-3 bg-[#E8F5E9] border border-[#C8E6C9] rounded-lg text-xs text-[#2E7D32] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{passwordSuccess}</span>
          </div>
        )}

        {passwordError && (
          <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] rounded-lg text-xs text-[#B91C1C] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{passwordError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#48443F]">
              New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                className="w-full pl-10 pr-10 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#888279] hover:text-[#141413]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#48443F]">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>
        </div>

        {newPassword && (
          <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E8E3D9] space-y-1">
            <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
              Password Strength:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 text-[11px]">
              <span className={passwordCheck.hasMinLength ? "text-[#2E7D32]" : "text-[#888279]"}>
                &bull; 8+ chars
              </span>
              <span className={passwordCheck.hasUpperCase ? "text-[#2E7D32]" : "text-[#888279]"}>
                &bull; Uppercase
              </span>
              <span className={passwordCheck.hasNumber ? "text-[#2E7D32]" : "text-[#888279]"}>
                &bull; Number
              </span>
              <span className={passwordCheck.hasSpecialChar ? "text-[#2E7D32]" : "text-[#888279]"}>
                &bull; Special char
              </span>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-[#F0ECE4] flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={savingPassword || !newPassword}
          >
            <Lock className="w-3.5 h-3.5 mr-1" />
            {savingPassword ? "Updating password..." : "Change Password"}
          </Button>
        </div>
      </form>

      {/* 4. Privacy & Data Rights (GDPR / CCPA) */}
      <div className="bg-white p-6 rounded-2xl border border-[#E8E3D9] shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#141413] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#967046]" />
            <span>Privacy &amp; Data Rights (GDPR / CCPA)</span>
          </h3>
          <p className="text-xs text-[#78716C] mt-1">
            Exercise your rights to export your full silhouette records or permanently delete your body measurements and account.
          </p>
        </div>

        {privacyMessage && (
          <div className="p-3 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs text-[#141413]">
            {privacyMessage}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-[#F0ECE4]">
          <div>
            <span className="block text-xs font-semibold text-[#141413]">Export Personal Data</span>
            <span className="block text-[11px] text-[#78716C]">
              Download an archival JSON copy of your profile, anatomical measurements, and recommendation history.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportData}
            disabled={exporting}
            className="shrink-0"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            {exporting ? "Generating..." : "Download Export"}
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-[#F0ECE4]">
          <div>
            <span className="block text-xs font-semibold text-rose-700">Delete Account &amp; Biometric Vault</span>
            <span className="block text-[11px] text-[#78716C]">
              Permanently purges your body profile and login. Non-reversible right-to-be-forgotten action.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowDeleteModal(true)}
            className="text-rose-700 border-rose-200 hover:bg-rose-50 shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" />
            Delete Account
          </Button>
        </div>
      </div>

      {/* Account Deletion Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-rose-200 shadow-2xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center text-lg">
              ⚠️
            </div>
            <div>
              <h3 className="text-base font-bold text-[#141413]">Permanently Delete Account?</h3>
              <p className="text-xs text-[#78716C] mt-1 leading-relaxed">
                This will immediately purge your profile, manual body measurements, scan history, and account credentials. Retail feedback is anonymized and unlinked.
              </p>
            </div>
            <div className="p-3 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg space-y-2">
              <label className="block text-[11px] font-semibold text-[#141413]">
                Type <span className="font-mono text-rose-700 font-bold">DELETE MY DATA</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                placeholder="DELETE MY DATA"
                className="w-full px-3 py-2 bg-white border border-[#DDD6C8] rounded-md font-mono text-xs uppercase"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmation("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={deletingAccount || deleteConfirmation.trim().toUpperCase() !== "DELETE MY DATA"}
                onClick={handleDeleteAccount}
                className="bg-rose-700 hover:bg-rose-800 text-white"
              >
                {deletingAccount ? "Purging..." : "Permanently Delete"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Session Sign Out */}
      <div className="bg-white p-6 rounded-2xl border border-[#E8E3D9] shadow-xs flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#141413]">
            Active Session
          </h3>
          <p className="text-xs text-[#78716C]">
            Sign out of your account on this device.
          </p>
        </div>

        <form action={signOutAction}>
          <Button type="submit" variant="outline" size="sm">
            <LogOut className="w-3.5 h-3.5 mr-1 text-[#B91C1C]" />
            Sign Out
          </Button>
        </form>
      </div>
    </div>
  );
}
