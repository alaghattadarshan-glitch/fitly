import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "neutral" | "subtle" | "dark" | "outline" | "gold";
  size?: "sm" | "md";
  children: React.ReactNode;
}

export function Badge({
  className,
  variant = "subtle",
  size = "sm",
  children,
  ...props
}: BadgeProps) {
  const baseStyles = "inline-flex items-center font-medium uppercase tracking-wider rounded-full transition-colors";

  const variantStyles = {
    subtle: "bg-[#EFECE5] text-[#48443F] border border-[#E3DDCF]",
    neutral: "bg-white text-[#1C1A18] border border-[#E8E3D9] shadow-2xs",
    dark: "bg-[#141413] text-[#FAF8F5] border border-[#141413]",
    outline: "bg-transparent text-[#66615A] border border-[#D8D2C4]",
    gold: "bg-[#F7F2EB] text-[#8C6338] border border-[#DECDBB]",
  };

  const sizeStyles = {
    sm: "text-[10px] px-2.5 py-0.5 gap-1.5",
    md: "text-xs px-3 py-1 gap-1.5",
  };

  return (
    <span className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)} {...props}>
      {children}
    </span>
  );
}
