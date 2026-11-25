"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { adminHeading, adminPage, dashboardColumns, dashboardStatCard, dashboardStats, PaymentRowsSkeleton, ProfitReportSkeleton, Skeleton } from "./admin-skeleton";

export default function AdminLoading() {
  return <Suspense fallback={<DashboardLoading />}><AdminLoadingForView /></Suspense>;
}

function AdminLoadingForView() {
  const view = useSearchParams().get("view");
  if (view === "payments" || view === "profit") {
    return (
      <main className={adminPage}>
        <h1 className={adminHeading}>{view === "payments" ? "কিস্তি" : "লভ্যাংশ"}</h1>
        <div className="rounded-[14px] border border-slate-200 bg-white px-4 sm:px-6">
          <div aria-hidden="true" className="flex min-h-[73px] items-center gap-3 border-b border-slate-200 motion-safe:animate-pulse">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="ml-auto h-9 w-24" />
          </div>
          {view === "payments" ? (
            <>
              <div aria-hidden="true" className="space-y-3 border-b border-slate-100 py-4 motion-safe:animate-pulse">
                <div className="flex gap-2">
                  {[0, 1, 2, 3].map((filter) => <Skeleton key={filter} className="h-11 w-16" />)}
                </div>
                <Skeleton className="h-11 w-full" />
              </div>
              <PaymentRowsSkeleton />
            </>
          ) : (
            <div className="py-5"><ProfitReportSkeleton /></div>
          )}
        </div>
      </main>
    );
  }

  return <DashboardLoading />;
}

function DashboardLoading() {
  return (
    <main className={adminPage}>
      <h1 className={adminHeading}>ড্যাশবোর্ড</h1>
      <div role="status">
        <span className="sr-only">ড্যাশবোর্ড লোড হচ্ছে</span>
        <div aria-hidden="true" className="space-y-5">
          <div className={dashboardStats}>
            {[0, 1, 2].map((card) => (
              <div key={card} className={dashboardStatCard}>
                <div className="motion-safe:animate-pulse">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-6 w-6 rounded-lg sm:h-8 sm:w-8" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                  <Skeleton className="mt-2 h-[30px] w-24 sm:h-10 sm:w-32" />
                  {card !== 2 && <Skeleton className="mt-1 h-5 w-3/4 max-w-32" />}
                </div>
              </div>
            ))}
          </div>
          <div className={dashboardColumns}>
            <div className="min-w-0 rounded-[14px] border border-slate-200 bg-white px-3.5 sm:px-6">
              <div className="flex min-h-[60px] items-center justify-between gap-3 border-b border-slate-200 motion-safe:animate-pulse sm:min-h-[73px]">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-16" />
              </div>
              <PaymentRowsSkeleton />
            </div>
            <div className="min-w-0 rounded-[14px] border border-slate-200 bg-white px-3.5 sm:px-6">
              <div className="motion-safe:animate-pulse">
                <div className="flex min-h-[60px] items-center justify-between gap-3 border-b border-slate-200 sm:min-h-[73px]">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <div className="space-y-3 py-5">
                  <Skeleton className="h-11 w-32" />
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-5 w-8" />
                  </div>
                  <Skeleton className="h-2 w-full rounded-full" />
                </div>
                <div className="divide-y divide-slate-100 border-t border-slate-100 pb-2">
                  {[0, 1].map((row) => (
                    <div key={row} className="flex min-h-[50px] items-center justify-between">
                      <Skeleton className="h-5 w-24" />
                      <Skeleton className="h-5 w-16" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
