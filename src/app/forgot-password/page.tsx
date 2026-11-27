import React from "react";
import Link from "next/link";
import { ShieldCheck, KeyRound, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Password Recovery — FITLY",
};

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-[#FAF8F5] px-4 py-12">
      <div className="w-full max-w-lg bg-white border border-[#E8E3D9] rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#967046]">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-[#141413]">
            Account &amp; Password Recovery
          </h1>
          <p className="text-sm text-[#5C574F] leading-relaxed">
            FITLY does not collect or require an email address for registration, so automated email password-reset links are intentionally disabled.
          </p>
        </div>

        <div className="space-y-3 text-xs text-[#5C574F] bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg p-4 leading-relaxed">
          <p className="font-semibold text-[#141413] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#967046]" />
            <span>Secure Recovery Options</span>
          </p>
          <p>
            <strong>1. Authenticated Password Change:</strong> If you are currently signed in, you can update your password directly from{" "}
            <Link href="/dashboard/settings" className="underline font-semibold text-[#141413]">
              Dashboard Settings
            </Link>
            .
          </p>
          <p>
            <strong>2. Administrator-Assisted Recovery:</strong> If you lost access to your password, contact support via{" "}
            <Link href="/contact" className="underline font-semibold text-[#141413]">
              Contact Support
            </Link>
            . Passwords are stored using one-way salted cryptographic hashes (`scrypt`) and can never be viewed by administrators—only replaced after identity verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-[#141413] text-white text-xs font-semibold hover:bg-[#292623] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center px-4 py-2.5 rounded-md border border-[#E8E3D9] text-xs font-semibold text-[#141413] hover:bg-[#FAF8F5]"
          >
            Create New Account
          </Link>
        </div>
      </div>
    </div>
  );
}
