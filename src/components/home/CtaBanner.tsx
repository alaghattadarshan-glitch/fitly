import React from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function CtaBanner() {
  return (
    <section className="py-20 sm:py-28 bg-[#141413] text-[#FAF8F5] relative overflow-hidden border-t border-[#292623]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 relative z-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#221F1C] border border-[#3E3832] text-xs text-[#D8D2C4]">
          <Sparkles className="w-3.5 h-3.5 text-[#C28E58]" />
          <span>Universal Fashion Sizing Platform</span>
        </div>

        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight text-[#FAF8F5] max-w-3xl mx-auto leading-tight">
          Step into clothes made to fit your real proportions.
        </h2>

        <p className="text-base sm:text-lg text-[#A8A29E] max-w-2xl mx-auto leading-relaxed">
          Join thousands of shoppers who have permanently eliminated sizing charts, return slips, and ill-fitting garments.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Button
            href="/signup"
            size="lg"
            variant="gold"
            className="w-full sm:w-auto px-8"
          >
            <span>Create My Fit Profile</span>
            <ArrowUpRight className="w-4 h-4" />
          </Button>
          <Button
            href="/for-brands"
            size="lg"
            variant="outline"
            className="w-full sm:w-auto text-[#FAF8F5] border-[#3E3832] hover:bg-[#221F1C] hover:border-[#FAF8F5]"
          >
            For Fashion Brands
          </Button>
        </div>

        <p className="text-xs text-[#78716C] pt-2">
          Takes under 3 minutes &bull; Free forever for shoppers &bull; No hardware required
        </p>
      </div>
    </section>
  );
}
