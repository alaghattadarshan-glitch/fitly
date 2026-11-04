"use client";

import React, { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[FITLY Application Error]", error);
  }, [error]);

  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center bg-[#FAF8F5] px-4 text-center">
      <div className="w-12 h-12 rounded-full bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center mb-4">
        <AlertCircle className="w-6 h-6" />
      </div>
      <span className="text-xs uppercase font-semibold tracking-widest text-[#B91C1C] mb-2">
        System Notice
      </span>
      <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#141413] tracking-tight mb-4">
        Something unexpected occurred
      </h1>
      <p className="text-sm sm:text-base text-[#66615A] max-w-md mb-8 leading-relaxed">
        We encountered an error while resolving this request. Please refresh or try again.
      </p>
      <div className="flex items-center gap-3">
        <Button onClick={() => reset()} variant="primary">
          <RefreshCw className="w-4 h-4" />
          <span>Try Again</span>
        </Button>
        <Button href="/" variant="outline">
          Return to Home
        </Button>
      </div>
    </div>
  );
}
