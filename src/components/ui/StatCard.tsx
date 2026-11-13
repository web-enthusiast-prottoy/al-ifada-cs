import React from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: string;
  className?: string;
}

export function StatCard({ title, value, subtitle, icon, trend, className }: StatCardProps) {
  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between hover:border-acs-emerald-700/50 transition-colors",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-sm font-medium text-slate-500">{title}</span>
        {icon && <div className="text-acs-emerald-800 p-2 bg-acs-emerald-50 rounded-lg">{icon}</div>}
      </div>
      <div>
        <div className="text-2xl lg:text-3xl font-bold text-acs-slate-900 tracking-tight">{value}</div>
        {(subtitle || trend) && (
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
            {trend && <span className="text-acs-emerald-800 font-semibold">{trend}</span>}
            {subtitle && <span>{subtitle}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
