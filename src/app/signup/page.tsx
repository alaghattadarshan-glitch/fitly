"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Lock, User, Eye, EyeOff, AlertCircle, ArrowRight, Check } from "lucide-react";
import { validatePassword } from "@/lib/utils";
import { registerWithUsernameAction } from "@/app/actions/auth";

export default function SignUpPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [needsCustomUsername, setNeedsCustomUsername] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const passwordCheck = validatePassword(password);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await registerWithUsernameAction({
        fullName,
        username: needsCustomUsername ? username : undefined,
        password,
        confirmPassword,
        agreeTerms,
      });

      if (!res.success) {
        if (res.needsCustomUsername) {
          setNeedsCustomUsername(true);
        }
        setErrorMsg(res.error || "Unable to create account.");
        setLoading(false);
        return;
      }

      router.push(res.redirectTo || "/dashboard/body-profile/edit");
      router.refresh();
    } catch {
      setErrorMsg("An unexpected error occurred while creating your account.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center bg-[#FAF8F5] px-4 py-12">
      <div className="w-full max-w-md bg-white border border-[#E8E3D9] rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-2 text-center">
          <span className="inline-block px-2.5 py-0.5 rounded-sm bg-[#F3EFE9] border border-[#E3DDCF] text-[10px] font-mono uppercase tracking-[0.2em] text-[#967046]">
            FITLY Demo Account
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
            Create Your Fit Profile
          </h1>
          <p className="text-xs sm:text-sm text-[#66615A]">
            Register with your Full Name and Password. No email address required.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-[#FAF0EE] border border-[#F5D8D4] text-[#A04030] text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="signup-fullname" className="text-xs font-semibold text-[#141413] block">
              Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signup-fullname"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Darshan Prabhu"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] text-sm text-[#141413] placeholder-[#A8A29E] focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>

          {needsCustomUsername && (
            <div className="space-y-1.5 p-3 rounded-lg bg-[#FAF8F5] border border-[#E3DDCF]">
              <label htmlFor="signup-username" className="text-xs font-semibold text-[#141413] block">
                Unique Username *
              </label>
              <input
                id="signup-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. darshan_fit_99"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#E8E3D9] bg-white text-sm text-[#141413] placeholder-[#A8A29E] focus:outline-none focus:border-[#141413]"
              />
              <p className="text-[11px] text-[#78716C]">
                3–30 characters (letters, numbers, _, ., -). Keeps your Full Name as display name.
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="signup-password" className="text-xs font-semibold text-[#141413] block">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] text-sm text-[#141413] focus:outline-none focus:border-[#141413]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#78716C] hover:text-[#141413]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] text-[#78716C]">
              <span className={passwordCheck.hasMinLength ? "text-emerald-700 flex items-center gap-1" : "flex items-center gap-1"}>
                <Check className="w-3 h-3" /> 8+ characters
              </span>
              <span className={passwordCheck.hasUpperCase ? "text-emerald-700 flex items-center gap-1" : "flex items-center gap-1"}>
                <Check className="w-3 h-3" /> Uppercase letter
              </span>
              <span className={passwordCheck.hasLowerCase ? "text-emerald-700 flex items-center gap-1" : "flex items-center gap-1"}>
                <Check className="w-3 h-3" /> Lowercase letter
              </span>
              <span className={passwordCheck.hasNumber && passwordCheck.hasSpecialChar ? "text-emerald-700 flex items-center gap-1" : "flex items-center gap-1"}>
                <Check className="w-3 h-3" /> Number &amp; symbol
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-confirm" className="text-xs font-semibold text-[#141413] block">
              Confirm Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signup-confirm"
                type={showConfirmPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] text-sm text-[#141413] focus:outline-none focus:border-[#141413]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#78716C] hover:text-[#141413]"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#5C574F] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 rounded border-[#D5CEC2]"
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="underline text-[#141413]">
                Terms and Conditions
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline text-[#141413]">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          <Button type="submit" disabled={loading} className="w-full justify-center" size="lg">
            <span>{loading ? "Creating Account..." : "Create Universal Account"}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <p className="text-[11px] text-center text-[#888279]">
          Demo prototype accounts are for local/preview testing and not intended for production use.
        </p>

        <p className="text-center text-xs text-[#66615A] pt-2 border-t border-[#F0ECE4]">
          Already have a FITLY account?{" "}
          <Link href="/login" className="font-semibold text-[#141413] underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
