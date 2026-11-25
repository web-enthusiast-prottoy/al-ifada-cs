export const adminPage = "mx-auto w-full max-w-[1248px] space-y-5 px-4 py-6 sm:px-6 sm:py-9 lg:px-9";
export const adminHeading = "text-[29px] leading-tight text-acs-emerald-950 sm:text-4xl";
export const dashboardStats = "grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4";
export const dashboardStatCard = "min-w-0 rounded-[14px] border border-slate-200 bg-white p-3 last:col-span-2 sm:px-5 sm:py-4 sm:last:col-span-1";
export const dashboardColumns = "grid items-start gap-4 lg:grid-cols-[minmax(0,1.95fr)_minmax(0,1fr)]";

export function Skeleton({ className }: { className: string }) {
  return <div className={`rounded-md bg-slate-200/70 ${className}`} />;
}

export function PaymentRowsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">কিস্তির তালিকা লোড হচ্ছে</span>
      <div aria-hidden="true" className="divide-y divide-slate-100 motion-safe:animate-pulse">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="grid min-h-[72px] grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 min-[440px]:grid-cols-[minmax(0,1fr)_minmax(56px,0.6fr)_auto_auto] sm:gap-4">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
              <Skeleton className="h-6 w-6 shrink-0 rounded-lg sm:h-[34px] sm:w-[34px]" />
              <div className="w-full min-w-0 space-y-1.5">
                <Skeleton className="h-4 w-4/5 max-w-28" />
                <Skeleton className="h-3 w-3/5 max-w-20" />
              </div>
            </div>
            <Skeleton className="hidden h-3 w-3/4 max-w-16 min-[440px]:block" />
            <Skeleton className="h-4 w-10 sm:w-14" />
            <Skeleton className="h-3 w-12 sm:w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
