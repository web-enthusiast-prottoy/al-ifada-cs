import { adminHeading, adminPage, Skeleton } from "../admin-skeleton";

export default function SettingsLoading() {
  return (
    <main className={adminPage}>
      <h1 className={adminHeading}>সেটিংস</h1>
      <div role="status">
        <span className="sr-only">সেটিংস লোড হচ্ছে</span>
        <div aria-hidden="true" className="grid items-start gap-4 motion-safe:animate-pulse lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <div className="space-y-4 rounded-[14px] border border-slate-200 bg-white p-4 sm:p-6">
            <Skeleton className="h-6 w-40" />
            <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
              {[0, 1, 2].map((field) => <Skeleton key={field} className="h-11" />)}
            </div>
            <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              {[0, 1, 2, 3, 4].map((field) => <Skeleton key={field} className="h-11" />)}
            </div>
          </div>
          <div className="space-y-4">
            {[0, 1].map((section) => (
              <div key={section} className="space-y-4 rounded-[14px] border border-slate-200 bg-white p-4 sm:p-6">
                <Skeleton className="h-6 w-32" />
                <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                  <Skeleton className="h-11" />
                  <Skeleton className="h-11" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
