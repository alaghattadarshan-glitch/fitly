"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import {
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { isValidEmail, validatePassword } from "@/lib/utils";

export default function SignUpPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Email verification screen state
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendFeedback, setResendFeedback] = useState<string | null>(null);

  const configured = isSupabaseConfigured();
  const passwordCheck = validatePassword(password);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // 1. Client-side validations
    if (!fullName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (!passwordCheck.isValid) {
      setErrorMsg("Password does not meet all security requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    if (!agreeTerms) {
      setErrorMsg("You must agree to the Terms and Conditions and Privacy Policy.");
      return;
    }

    if (!configured) {
      setErrorMsg(
        "Supabase credentials are not configured in .env.local. Please configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to register live accounts."
      );
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const redirectUrl = `${window.location.origin}/auth/callback?next=/onboarding`;

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      // Check for duplicate account where identities array is empty
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setErrorMsg("An account with this email address already exists. Please sign in instead.");
        setLoading(false);
        return;
      }

      // Registration succeeded; display email verification screen
      setRegisteredEmail(trimmedEmail);
      setResendCooldown(60);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed. Please try again.";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!registeredEmail || resendCooldown > 0) return;
    setResendLoading(true);
    setResendFeedback(null);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const redirectUrl = `${window.location.origin}/auth/callback?next=/onboarding`;
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: registeredEmail,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setResendFeedback("Verification email resent successfully. Please check your inbox.");
        setResendCooldown(60);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to resend verification email.";
      setErrorMsg(msg);
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center bg-[#FAF8F5] py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white p-8 sm:p-10 rounded-2xl border border-[#E8E3D9] shadow-xs">
        {/* Header */}
        <div className="text-center space-y-3 mb-6">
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
            {registeredEmail ? "Verify Your Email" : "Create Your Account"}
          </h1>
          <p className="text-xs text-[#78716C] max-w-sm mx-auto">
            {registeredEmail
              ? "We have dispatched a confirmation link to finalize your universal fit profile."
              : "Measure once. Unlock accurate clothing sizes across every brand."}
          </p>
        </div>

        {/* Supabase unconfigured diagnostic notice */}
        {!configured && !registeredEmail && (
          <div className="mb-6 p-3.5 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl text-xs text-[#92400E] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
            <div>
              <span className="font-semibold block text-[#78350F]">
                Supabase Configuration Required
              </span>
              <span>
                To register real accounts and send verification emails, copy `.env.example` to `.env.local` and configure your Supabase URL and Anon Key.
              </span>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {errorMsg && (
          <div className="mb-6 p-3.5 bg-[#FEE2E2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Email Verification State */}
        {registeredEmail ? (
          <div className="text-center py-4 space-y-6">
            <div className="w-14 h-14 rounded-full bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center mx-auto shadow-2xs">
              <Mail className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-serif font-bold text-[#141413]">
                Check Your Inbox
              </h2>
              <p className="text-xs text-[#66615A] leading-relaxed">
                We sent a verification link to: <br />
                <strong className="text-[#141413] font-semibold">{registeredEmail}</strong>
              </p>
              <p className="text-xs text-[#888279] pt-1">
                Click the confirmation link in the email to activate your account and start your onboarding wizard.
              </p>
            </div>

            {resendFeedback && (
              <div className="p-3 bg-[#E8F5E9] border border-[#C8E6C9] rounded-lg text-xs text-[#2E7D32]">
                {resendFeedback}
              </div>
            )}

            <div className="pt-2 space-y-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full text-xs"
                disabled={resendCooldown > 0 || resendLoading}
                onClick={handleResendVerification}
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1" />
                {resendCooldown > 0
                  ? `Resend available in ${resendCooldown}s`
                  : "Resend Verification Email"}
              </Button>

              <div className="pt-2">
                <Link
                  href="/login"
                  className="text-xs font-semibold text-[#141413] underline hover:text-[#967046] transition-colors"
                >
                  Already verified? Sign In &rarr;
                </Link>
              </div>
            </div>
          </div>
        ) : (
          /* Registration Form */
          <form onSubmit={handleRegister} className="space-y-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#48443F]">
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
                />
              </div>
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#48443F]">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413]"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#48443F]">
                Password *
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

              {/* Security Requirements live indicator */}
              {password && (
                <div className="p-2.5 bg-[#FAF8F5] rounded-lg border border-[#E8E3D9] space-y-1 mt-1.5">
                  <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
                    Password Strength:
                  </span>
                  <div className="grid grid-cols-2 gap-1 text-[11px]">
                    <span className={passwordCheck.hasMinLength ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; 8+ characters
                    </span>
                    <span className={passwordCheck.hasUpperCase ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; 1 Uppercase
                    </span>
                    <span className={passwordCheck.hasLowerCase ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; 1 Lowercase
                    </span>
                    <span className={passwordCheck.hasNumber ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; 1 Number
                    </span>
                    <span className={passwordCheck.hasSpecialChar ? "text-[#2E7D32]" : "text-[#888279]"}>
                      &bull; 1 Special character
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#48443F]">
                Confirm Password *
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
              {confirmPassword && password !== confirmPassword && (
                <p className="text-[11px] text-[#B91C1C]">Passwords do not match</p>
              )}
            </div>

            {/* Agreement Checkbox */}
            <div className="pt-2 flex items-start gap-2.5">
              <input
                id="terms"
                type="checkbox"
                required
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#E8E3D9] accent-[#141413] cursor-pointer"
              />
              <label htmlFor="terms" className="text-xs text-[#66615A] leading-relaxed cursor-pointer">
                I agree to the{" "}
                <Link
                  href="/terms"
                  target="_blank"
                  className="text-[#141413] underline font-medium hover:text-[#967046]"
                >
                  Terms and Conditions
                </Link>{" "}
                and acknowledge the{" "}
                <Link
                  href="/privacy"
                  target="_blank"
                  className="text-[#141413] underline font-medium hover:text-[#967046]"
                >
                  Privacy Policy
                </Link>
                .
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full py-2.5 text-xs mt-2"
              disabled={loading}
            >
              {loading ? "Creating Account..." : "Create Universal Account"}
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </form>
        )}

        {/* Footer */}
        <div className="pt-6 mt-6 text-center text-xs text-[#78716C] border-t border-[#F0ECE4]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-[#141413] font-semibold underline hover:text-[#967046]"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
