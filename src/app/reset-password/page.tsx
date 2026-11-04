"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { validatePassword } from "@/lib/utils";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const configured = isSupabaseConfigured();
  const passwordCheck = validatePassword(password);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!passwordCheck.isValid) {
      setErrorMsg("Please satisfy all password security requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    if (!configured) {
      setErrorMsg("Supabase credentials not configured in .env.local.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setSuccess(true);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update password";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center bg-[#FAF8F5] py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-2xl border border-[#E8E3D9] shadow-xs">
        {/* Header */}
        <div className="text-center space-y-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 group focus:outline-none"
          >
            <div className="w-8 h-8 rounded-sm bg-[#141413] flex items-center justify-center text-[#FAF8F5] font-serif font-bold text-lg">
              F
            </div>
            <span className="font-serif text-xl tracking-[0.2em] font-bold text-[#141413] uppercase">
              FITLY
            </span>
          </Link>
          <h1 className="text-2xl font-serif font-bold text-[#141413]">
            Set New Password
          </h1>
          <p className="text-xs text-[#78716C] max-w-sm mx-auto">
            Choose a strong, unique password to secure your universal sizing profile.
          </p>
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] rounded-lg text-xs text-[#B91C1C] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {success ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-serif font-bold text-[#141413]">
                Password Successfully Updated
              </h3>
              <p className="text-xs text-[#66615A] leading-relaxed">
                Your password has been changed. Your new credentials are now active.
              </p>
            </div>

            <div className="pt-4">
              <Button href="/dashboard" variant="primary" className="w-full text-xs">
                <span>Continue to Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            {/* New Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#48443F]">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                  className="w-full pl-10 pr-10 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#888279] hover:text-[#141413] focus:outline-none"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password checklist */}
              {password && (
                <div className="p-3 bg-[#FAF8F5] rounded-lg border border-[#E8E3D9] space-y-1.5 mt-2">
                  <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
                    Security Requirements:
                  </span>
                  <div className="grid grid-cols-2 gap-1 text-[11px]">
                    <span className={passwordCheck.hasMinLength ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; 8+ characters
                    </span>
                    <span className={passwordCheck.hasUpperCase ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; Uppercase letter
                    </span>
                    <span className={passwordCheck.hasLowerCase ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; Lowercase letter
                    </span>
                    <span className={passwordCheck.hasNumber ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; 1 Number
                    </span>
                    <span className={passwordCheck.hasSpecialChar ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; 1 Special char
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#48443F]">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                  className="w-full pl-10 pr-10 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#888279] hover:text-[#141413] focus:outline-none"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full py-2.5 text-xs"
              disabled={loading}
            >
              {loading ? "Updating password..." : "Update Password"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
