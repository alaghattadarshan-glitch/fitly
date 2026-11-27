"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Lock, User, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { loginWithUsernameAction } from "@/app/actions/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const err = searchParams.get("error");
  const messageParam = searchParams.get("message");
  const urlError =
    err === "unauthorized"
      ? "Please sign in with your name and password to access that page."
      : null;
  const urlInfo =
    messageParam === "password_updated"
      ? "Your password was updated successfully. Sign in with your new password."
      : null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await loginWithUsernameAction({
        username,
        password,
        redirectTo: searchParams.get("redirect_to"),
      });

      if (!res.success) {
        setErrorMsg(res.error || "Invalid name/username or password.");
        setLoading(false);
        return;
      }

      router.push(res.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("An unexpected error occurred during sign in.");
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
            Sign In to FITLY
          </h1>
          <p className="text-xs sm:text-sm text-[#66615A]">
            Enter your Full Name or Username and password to access your body profile and fit wardrobe.
          </p>
        </div>

        {(errorMsg || urlError) && (
          <div className="p-3.5 rounded-lg bg-[#FAF0EE] border border-[#F5D8D4] text-[#A04030] text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg || urlError}</span>
          </div>
        )}

        {urlInfo && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{urlInfo}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-username" className="text-xs font-semibold text-[#141413] block">
              Full Name or Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. Darshan Prabhu"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] text-sm text-[#141413] placeholder-[#A8A29E] focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="text-xs font-semibold text-[#141413]">
                Password
              </label>
              <Link href="/forgot-password" className="text-[11px] text-[#967046] hover:underline">
                Need recovery help?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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
          </div>

          <Button type="submit" disabled={loading} className="w-full justify-center" size="lg">
            <span>{loading ? "Signing In..." : "Sign In"}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <p className="text-center text-xs text-[#66615A] pt-2 border-t border-[#F0ECE4]">
          New to FITLY?{" "}
          <Link href="/signup" className="font-semibold text-[#141413] underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[85vh] bg-[#FAF8F5]" />}>
      <LoginForm />
    </Suspense>
  );
}
