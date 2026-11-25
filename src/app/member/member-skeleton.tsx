import type { ReactNode } from "react";
import type { MemberView } from "./member-view";

const card = "rounded-xl border border-slate-200 bg-white";

function Bar({ className }: { className: string }) {
  return <div className={`rounded-md bg-slate-200/70 ${className}`} />;
}

function Placeholder({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">{children}</div>
    </div>
  );
}

export function MemberRowsSkeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <Placeholder label={label}>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex min-h-[68px] items-center gap-3 py-3">
            <Bar className="h-9 w-9 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Bar className="h-4 w-3/4 max-w-40" />
              <Bar className="h-3 w-1/2 max-w-24" />
            </div>
            <Bar className="h-5 w-14 sm:w-20" />
          </div>
        ))}
      </div>
    </Placeholder>
  );
}

export function MemberFormSkeleton({ label }: { label: string }) {
  return (
    <Placeholder label={label}>
      <div className="space-y-3">
        <Bar className="h-5 w-2/5 max-w-32" />
        <Bar className="h-11 w-full" />
        <div className="grid grid-cols-2 gap-3">
          <Bar className="h-11" />
          <Bar className="h-11" />
        </div>
      </div>
    </Placeholder>
  );
}

export function MemberViewSkeleton({ view = "overview" }: { view?: MemberView }) {
  if (view === "profile" || view === "qard") {
    return <div className={`${card} max-w-2xl p-5`}><MemberFormSkeleton label="হিসাবের তথ্য লোড হচ্ছে" /></div>;
  }

  if (view !== "overview") {
    return (
      <div className="space-y-5">
        <div className={`${card} p-5`}>
          <Placeholder label="হিসাবের তথ্য লোড হচ্ছে">
            <div className="space-y-3">
              <Bar className="h-6 w-32 sm:w-44" />
              <Bar className="h-4 w-24 sm:w-36" />
            </div>
          </Placeholder>
        </div>
        <div className={`${card} px-4 sm:px-6`}>
          <MemberRowsSkeleton label="লেনদেন লোড হচ্ছে" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Placeholder label="হিসাবের তথ্য লোড হচ্ছে">
        <div className="grid gap-5 lg:grid-cols-[1.18fr_.82fr]">
          <div className="space-y-5 rounded-xl bg-acs-emerald-950 p-6 sm:p-7">
            <div className="h-4 w-28 rounded-md bg-white/15" />
            <div className="h-12 w-44 max-w-full rounded-md bg-white/20" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="h-16 rounded-xl bg-white/10" />
              <div className="h-16 rounded-xl bg-white/10" />
            </div>
          </div>
          <div className={`${card} space-y-5 p-6 sm:p-7`}>
            <div className="flex items-center gap-3">
              <Bar className="h-11 w-11" />
              <Bar className="h-5 w-36" />
            </div>
            <div className="space-y-3 rounded-xl bg-acs-emerald-50 p-5">
              <Bar className="h-4 w-28" />
              <Bar className="h-9 w-36" />
            </div>
            <Bar className="h-11 w-full" />
          </div>
        </div>
      </Placeholder>
      <div className={`${card} px-4 sm:px-6`}>
        <MemberRowsSkeleton label="মুনাফার ইতিহাস লোড হচ্ছে" rows={2} />
      </div>
    </div>
  );
}
