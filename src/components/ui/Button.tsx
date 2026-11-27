import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "gold";
  size?: "sm" | "md" | "lg";
  href?: string;
  external?: boolean;
  children: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      href,
      external,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-all duration-200 select-none cursor-pointer focus:outline-none disabled:opacity-50 disabled:pointer-events-none active:scale-[0.985]";

    const variantStyles = {
      primary:
        "bg-[#141413] text-[#FAF8F5] hover:bg-[#292623] shadow-xs border border-[#141413]",
      secondary:
        "bg-[#EFECE5] text-[#141413] hover:bg-[#E4DFD5] border border-[#E0DACE]",
      outline:
        "bg-transparent text-[#141413] border border-[#D5CEC2] hover:bg-[#F3EFE9] hover:border-[#141413]",
      ghost:
        "bg-transparent text-[#141413] hover:bg-[#F3EFE9] border border-transparent",
      gold:
        "bg-[#967046] text-white hover:bg-[#835E35] border border-[#967046]",
    };

    const sizeStyles = {
      sm: "text-xs px-3.5 py-2 min-h-[40px] rounded-md gap-1.5",
      md: "text-sm px-5 py-2.5 min-h-[44px] rounded-md gap-2",
      lg: "text-base px-6 py-3 min-h-[48px] rounded-md gap-2.5 font-medium tracking-tight",
    };

    const combined = cn(baseStyles, variantStyles[variant], sizeStyles[size], className);

    if (href) {
      if (external) {
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={combined}
          >
            {children}
          </a>
        );
      }
      return (
        <Link href={href} className={combined}>
          {children}
        </Link>
      );
    }

    return (
      <button ref={ref} className={combined} disabled={disabled} {...props}>
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
