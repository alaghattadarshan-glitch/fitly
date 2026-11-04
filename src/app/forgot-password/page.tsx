"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { isValidEmail } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const configured = isSupabaseConfigured();

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (!configured) {
      setErrorMsg(
        "Supabase credentials not configured in .env.local. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable live email delivery."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const redirectUrl = `${window.location.origin}/auth/callback?next=/reset-password`;

      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: redirectUrl,
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setSuccess(true);
        setResendCooldown(60);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to dispatch reset request";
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
            Reset Your Password
          </h1>
          <p className="text-xs text-[#78716C] max-w-sm mx-auto">
            Enter the email associated with your FITLY account and we will send you a secure password recovery link.
          </p>
        </div>

        {/* Configuration Notice */}
        {!configured && (
          <div className="p-3 bg-[#FEF3C7] border border-[#FDE68A] rounded-lg text-xs text-[#92400E] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Configuration Notice:</strong> Supabase environment variables are missing. Configure `.env.local` to send live reset emails.
            </span>
          </div>
        )}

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
                Recovery Email Dispatched
              </h3>
              <p className="text-xs text-[#66615A] leading-relaxed">
                If an account exists for <strong className="text-[#141413]">{email}</strong>, you will receive an email shortly with a secure password reset link.
              </p>
            </div>

            <div className="pt-4 space-y-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full text-xs"
                disabled={resendCooldown > 0 || loading}
                onClick={handleResetRequest}
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1" />
                {resendCooldown > 0
                  ? `Resend available in ${resendCooldown}s`
                  : "Resend Recovery Email"}
              </Button>

              <Link
                href="/login"
                className="inline-flex items-center text-xs font-semibold text-[#141413] hover:text-[#967046] transition-colors"
              >
                <ArrowLeft className="w-3 h-3 mr-1" />
                Return to Login
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleResetRequest} className="space-y-5">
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

            <Button
              type="submit"
              variant="primary"
              className="w-full py-2.5 text-xs"
              disabled={loading}
            >
              {loading ? "Sending link..." : "Send Password Reset Link"}
            </Button>

            <div className="text-center pt-2">
              <Link
                href="/login"
                className="inline-flex items-center text-xs text-[#78716C] hover:text-[#141413] transition-colors"
              >
                <ArrowLeft className="w-3 h-3 mr-1" />
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
