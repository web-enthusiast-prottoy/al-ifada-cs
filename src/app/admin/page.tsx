import { redirect } from "next/navigation";
import { Clock, Users, Wallet } from "lucide-react";
import { getProfitReport } from "@/lib/admin-profit-report";
import { dhakaCalendar } from "@/lib/profit-report";
import { getAdminMetrics } from "@/lib/admin-metrics";
import { isPaymentStatus } from "@/lib/admin-payment-status";
import { getAdminPayments } from "@/lib/admin-payments";
import { formatBDT, toBengaliNumerals } from "@/lib/utils";
import { AdminPayments } from "./admin-payments";
import { AdminProfit } from "./admin-profit";
import { getAdminSession } from "./admin-session";
import { LedgerReconciliation } from "./ledger-reconciliation";
import { adminHeading, adminPage, dashboardColumns, dashboardStats, dashboardStatCard } from "./admin-skeleton";

const monthFormat = new Intl.DateTimeFormat("bn-BD", {
  month: "long", year: "numeric", timeZone: "Asia/Dhaka",
});

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; status?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([getAdminSession(), searchParams]);
  if (user?.status !== "ACTIVE" || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
    redirect("/login");
  }

  const view = Array.isArray(params.view) ? params.view[0] : params.view;
  if (view === "payments") {
    const status = (Array.isArray(params.status) ? params.status[0] : params.status) ?? null;
    const filters = new URLSearchParams();
    if (isPaymentStatus(status)) filters.set("status", status);
    filters.set("sort", "oldest");
    const page = await getAdminPayments(filters).catch((error) => {
      console.error("Admin payment list initial load error:", error);
      return null;
    });
    return (
      <main className={adminPage}>
        <h1 className={adminHeading}>কিস্তি</h1>
        <AdminPayments preview={false} initialPage={page} initialQuery={filters.toString()} canReverse={user.role === "ADMIN"} />
      </main>
    );
  }

  if (view === "profit" && user.role === "ADMIN") {
    const { year, month } = dhakaCalendar(new Date());
    const report = await getProfitReport("monthly", year, month, year).catch((error) => {
      console.error("Profit analytics initial load error:", error);
      return null;
    });
    return (
      <main className={adminPage}>
        <h1 className={adminHeading}>লভ্যাংশ</h1>
        <AdminProfit initial={{ year, month, report }} />
      </main>
    );
  }

  const [metrics, preview] = await Promise.all([
    getAdminMetrics(),
    getAdminPayments(new URLSearchParams({ preview: "1" })).catch((error) => {
      console.error("Admin payment preview error:", error);
      return null;
    }),
  ]);
  const currentMonth = new Date(`${metrics.currentMonth}-01T00:00:00+06:00`);
  const collected = Math.min(100, Math.max(0, metrics.collectionRate));
  const cards = [
    { label: "মোট আমানত", Icon: Wallet, value: formatBDT(metrics.totalAUM), detail: `${toBengaliNumerals(metrics.totalShares)}টি সক্রিয় শেয়ার` },
    {
      label: "সক্রিয় সদস্য", Icon: Users, value: toBengaliNumerals(metrics.totalMembers), unit: "জন",
      detail: `${toBengaliNumerals(metrics.savingsMembers)} সঞ্চয় · ${toBengaliNumerals(metrics.investmentMembers)} বিনিয়োগ`,
    },
    { label: "যাচাই বাকি", Icon: Clock, value: `${toBengaliNumerals(metrics.pendingPaymentsCount)}টি`, unit: "কিস্তি", pending: true },
  ];

  return (
    <main className={adminPage}>
      <h1 className={adminHeading}>ড্যাশবোর্ড</h1>
      <section aria-label="প্রধান পরিসংখ্যান" className={dashboardStats}>
        {cards.map(({ label, Icon, value, unit, detail, pending }) => (
          <article key={label} className={dashboardStatCard}>
            <p className="flex items-center gap-1.5 text-[14px] text-slate-600 sm:gap-2 sm:text-base">
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg sm:h-8 sm:w-8 ${pending ? "bg-amber-50 text-amber-800" : "bg-acs-emerald-50 text-acs-emerald-800"}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              {label}
            </p>
            <p className="mt-2 break-words text-[24px] font-semibold leading-tight text-acs-emerald-950 tabular-nums sm:text-[33px]">
              {value} {unit && <span className="text-base sm:text-xl">{unit}</span>}
            </p>
            {detail && <p className="mt-1 text-[13px] text-slate-600 sm:text-[15px]">{detail}</p>}
          </article>
        ))}
      </section>
      <div className={dashboardColumns}>
        <AdminPayments preview initialPage={preview} initialQuery="preview=1" />
        <section aria-labelledby="admin-collection-title" className="min-w-0 rounded-[14px] border border-slate-200 bg-white px-3.5 sm:px-6">
          <div className="flex min-h-[60px] items-center justify-between gap-3 border-b border-slate-200 sm:min-h-[73px]">
            <h2 id="admin-collection-title" className="text-[21px] text-acs-emerald-950 sm:text-2xl">মাসিক আদায়</h2>
            {!Number.isNaN(currentMonth.getTime()) && (
              <time dateTime={metrics.currentMonth} className="text-[15px] text-slate-600">{monthFormat.format(currentMonth)}</time>
            )}
          </div>
          <div className="space-y-3 py-5">
            <p className="break-words text-[34px] font-semibold leading-tight text-acs-emerald-950 tabular-nums sm:text-4xl">{formatBDT(metrics.currentMonthCollected)}</p>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[15px] text-slate-600">মাসের লক্ষ্যের তুলনায় আদায়</p>
              <strong className="text-lg text-acs-emerald-800">{toBengaliNumerals(metrics.collectionRate)}%</strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-acs-emerald-100/60" role="progressbar" aria-label="মাসের লক্ষ্যের তুলনায় আদায়" aria-valuenow={collected} aria-valuetext={`${toBengaliNumerals(metrics.collectionRate)}%`}>
              <div className="h-full rounded-full bg-acs-emerald-800" style={{ width: `${collected}%` }} />
            </div>
          </div>
          <dl className="divide-y divide-slate-100 border-t border-slate-100 pb-2">
            <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-2">
              <dt className="text-slate-600">প্রত্যাশিত কিস্তি</dt>
              <dd className="font-semibold tabular-nums">{formatBDT(metrics.monthlyExpected)}</dd>
            </div>
            <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-2">
              <dt className="text-slate-600">আদায় বাকি</dt>
              <dd className="font-semibold tabular-nums">{formatBDT(Math.max(0, metrics.monthlyExpected - metrics.currentMonthCollected))}</dd>
            </div>
          </dl>
        </section>
      </div>
      {user.role === "ADMIN" && <LedgerReconciliation />}
    </main>
  );
}
