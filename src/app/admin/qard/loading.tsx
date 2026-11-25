import { adminHeading, adminPage, PaymentRowsSkeleton, Skeleton } from "../admin-skeleton";

export default function QardLoading() {
  return (
    <main className={adminPage}>
      <h1 className={adminHeading}>কর্জ আবেদন</h1>
      <div className="rounded-[14px] border border-slate-200 bg-white px-3.5 sm:px-6">
        <div aria-hidden="true" className="space-y-4 border-b border-slate-100 py-4 motion-safe:animate-pulse">
          <Skeleton className="h-6 w-36" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr]">
            <Skeleton className="col-span-2 h-11 sm:col-span-1" />
            <Skeleton className="h-11" />
            <Skeleton className="h-11" />
          </div>
        </div>
        <PaymentRowsSkeleton label="আবেদনের তালিকা লোড হচ্ছে" />
      </div>
    </main>
  );
}
