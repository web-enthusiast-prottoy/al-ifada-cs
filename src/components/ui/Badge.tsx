import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "success" | "warning" | "danger" | "gold" | "emerald" | "neutral";
}

export function Badge({ className, variant = "neutral", children, ...props }: BadgeProps) {
  const base =
    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide border";

  const variants = {
    success: "bg-emerald-50 text-emerald-800 border-emerald-300",
    warning: "bg-amber-50 text-amber-800 border-amber-300",
    danger: "bg-red-50 text-red-800 border-red-300",
    gold: "bg-acs-gold-50 text-acs-gold-800 border-acs-gold-400",
    emerald: "bg-acs-emerald-50 text-acs-emerald-800 border-acs-emerald-600",
    neutral: "bg-slate-100 text-slate-700 border-slate-300",
  };

  return (
    <span className={cn(base, variants[variant], className)} {...props}>
      {children}
    </span>
  );
}
