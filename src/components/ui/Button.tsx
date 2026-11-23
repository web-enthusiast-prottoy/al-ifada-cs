import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "outline-dark" | "gold" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, children, disabled, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium rounded-lg transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acs-gold-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none min-h-[44px] cursor-pointer";

    const variants = {
      primary: "bg-acs-emerald-800 text-white hover:bg-acs-emerald-700 active:bg-acs-emerald-900 border border-transparent shadow-sm",
      secondary:
        "border-2 border-acs-emerald-800 text-acs-emerald-800 hover:bg-acs-emerald-50 active:bg-acs-emerald-100",
      outline:
        "border-2 border-acs-emerald-800 text-acs-emerald-800 hover:bg-acs-emerald-50 active:bg-acs-emerald-100",
      "outline-dark":
        "border border-white/40 text-white hover:bg-white/10 hover:border-white active:bg-white/20",
      gold: "bg-acs-gold-600 text-acs-emerald-950 font-semibold hover:bg-acs-gold-500 active:bg-acs-gold-700 shadow-sm",
      ghost: "text-acs-emerald-800 hover:bg-acs-emerald-50 active:bg-acs-emerald-100",
      danger: "bg-red-700 text-white hover:bg-red-800 active:bg-red-900",
    };

    const sizes = {
      sm: "px-3 py-1.5 text-sm min-h-[36px]",
      md: "px-5 py-2.5 text-base min-h-[44px]",
      lg: "px-7 py-3.5 text-lg min-h-[50px]",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <svg
              className="motion-safe:animate-spin h-5 w-5 text-current"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            অপেক্ষা করুন...
          </span>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
