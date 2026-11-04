"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AccordionItemProps {
  id: string;
  question: string;
  answer: string;
  defaultOpen?: boolean;
}

export function AccordionItem({
  question,
  answer,
  defaultOpen = false,
}: AccordionItemProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[#E8E3D9] last:border-b-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full py-5 text-left flex items-center justify-between gap-4 transition-colors hover:text-[#000000] focus:outline-none"
        aria-expanded={isOpen}
      >
        <span className="text-base sm:text-lg font-medium text-[#1A1816] tracking-tight">
          {question}
        </span>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-[#888279] transition-transform duration-200 shrink-0",
            isOpen && "rotate-180 text-[#141413]"
          )}
        />
      </button>
      <div
        className={cn(
          "grid transition-all duration-200 ease-in-out",
          isOpen ? "grid-rows-[1fr] opacity-100 pb-5" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          <p className="text-sm sm:text-base text-[#66615A] leading-relaxed">
            {answer}
          </p>
        </div>
      </div>
    </div>
  );
}

export function Accordion({
  items,
  className,
}: {
  items: AccordionItemProps[];
  className?: string;
}) {
  return (
    <div className={cn("divide-y divide-[#E8E3D9]", className)}>
      {items.map((item, idx) => (
        <AccordionItem key={item.id || idx} {...item} />
      ))}
    </div>
  );
}
