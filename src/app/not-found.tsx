import { Button } from "@/components/ui/Button";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center bg-[#FAF8F5] px-4 text-center">
      <span className="text-xs uppercase font-semibold tracking-widest text-[#967046] mb-3">
        404 — Fit Mismatch
      </span>
      <h1 className="text-4xl sm:text-6xl font-serif font-bold text-[#141413] tracking-tight mb-4">
        Page Not Found
      </h1>
      <p className="text-sm sm:text-base text-[#66615A] max-w-md mb-8 leading-relaxed">
        The page or sizing resource you are searching for does not exist or may have been relocated.
      </p>
      <Button href="/" variant="primary">
        <ArrowLeft className="w-4 h-4" />
        <span>Return to FITLY Home</span>
      </Button>
    </div>
  );
}
