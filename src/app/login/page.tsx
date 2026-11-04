"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { isSafeRedirectPath } from "@/lib/utils";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Unconfirmed email helper state
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendFeedback, setResendFeedback] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  const err = searchParams.get("error");
  const messageParam = searchParams.get("message");
  const urlError =
    err === "auth_callback_failed"
      ? "Authentication callback failed or expired. Please sign in again."
      : err === "unauthorized"
      ? "Please sign in to access that protected page."
      : null;
  const urlInfo =
    messageParam === "password_updated"
      ? "Your password was updated successfully. Please sign in with your new password."
      : null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setUnconfirmedEmail(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg("Please enter both your email address and password.");
      return;
    }

    if (!configured) {
      setErrorMsg(
        "Supabase credentials not configured in .env.local. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable live authentication."
      );
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("email not confirmed")) {
          setUnconfirmedEmail(trimmedEmail);
          setErrorMsg("Your email address has not been confirmed yet. Please verify your email first.");
        } else if (error.message.toLowerCase().includes("invalid login credentials")) {
          setErrorMsg("Incorrect email or password. Please verify your credentials and try again.");
        } else {
          setErrorMsg(error.message);
        }
        setLoading(false);
        return;
      }

      if (data.user) {
        // Query user's profile to check if onboarding is completed
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", data.user.id)
          .single();

        const redirectTo = searchParams.get("redirect_to");

        if (profile && !profile.onboarding_completed) {
          router.push("/onboarding");
        } else if (redirectTo && isSafeRedirectPath(redirectTo)) {
          router.push(redirectTo);
        } else {
          router.push("/dashboard");
        }
        router.refresh();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!unconfirmedEmail || resendCooldown > 0) return;
    setResendFeedback(null);

    try {
      const supabase = createClient();
      const redirectUrl = `${window.location.origin}/auth/callback?next=/onboarding`;
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: unconfirmedEmail,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setResendFeedback("Verification email resent. Please check your inbox.");
        setResendCooldown(60);
      }
    } catch {
      setErrorMsg("Could not resend verification email.");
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
            Welcome Back
          </h1>
          <p className="text-xs text-[#78716C] max-w-sm mx-auto">
            Sign in to access your universal sizing profile & brand matches.
          </p>
        </div>

        {/* Configuration Notice */}
        {!configured && (
          <div className="p-3.5 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl text-xs text-[#92400E] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
            <div>
              <span className="font-semibold block text-[#78350F]">
                Supabase Credentials Unconfigured
              </span>
              <span>
                To sign in with live user accounts, configure your Supabase URL and Anon Key in `.env.local`.
              </span>
            </div>
          </div>
        )}

        {/* Info Banner */}
        {(infoMsg || urlInfo) && (
          <div className="p-3 bg-[#E8F5E9] border border-[#C8E6C9] rounded-lg text-xs text-[#2E7D32] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{infoMsg || urlInfo}</span>
          </div>
        )}

        {/* Error Banner */}
        {(errorMsg || urlError) && (
          <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] rounded-lg text-xs text-[#B91C1C] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg || urlError}</span>
          </div>
        )}

        {/* Resend Unconfirmed Email Box */}
        {unconfirmedEmail && (
          <div className="p-3 bg-[#F5F2EB] border border-[#E0DACE] rounded-lg text-xs text-[#57534E] space-y-2">
            <p>
              Didn&apos;t receive the confirmation email for <strong>{unconfirmedEmail}</strong>?
            </p>
            {resendFeedback && (
              <p className="text-[#2E7D32] font-medium">{resendFeedback}</p>
            )}
            <button
              type="button"
              disabled={resendCooldown > 0}
              onClick={handleResendConfirmation}
              className="text-xs font-semibold text-[#141413] underline hover:text-[#967046] flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3 h-3" />
              {resendCooldown > 0
                ? `Resend available in ${resendCooldown}s`
                : "Resend Confirmation Link"}
            </button>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#48443F]">
              Email Address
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

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-[#48443F]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-[11px] text-[#888279] hover:text-[#141413] transition-colors"
              >
                Forgot password?
              </Link>
            </div>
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
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full py-2.5 text-xs"
            disabled={loading}
          >
            {loading ? "Authenticating..." : "Sign In to FITLY"}
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </form>

        {/* Footer */}
        <div className="pt-4 text-center text-xs text-[#78716C] border-t border-[#F0ECE4]">
          Don&apos;t have a universal profile yet?{" "}
          <Link
            href="/signup"
            className="text-[#141413] font-semibold underline hover:text-[#967046]"
          >
            Create Profile Free
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-[85vh] flex items-center justify-center bg-[#FAF8F5]">
          <div className="w-8 h-8 rounded-full border-2 border-[#E8E3D9] border-t-[#141413] animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}

