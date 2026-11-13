import React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  accent?: "none" | "emerald" | "gold";
}

export function Card({ className, accent = "none", children, ...props }: CardProps) {
  const accentStyles = {
    none: "",
    emerald: "border-t-4 border-t-acs-emerald-800",
    gold: "border-t-4 border-t-acs-gold-600",
  };

  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-slate-800 transition-shadow",
        accentStyles[accent],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
