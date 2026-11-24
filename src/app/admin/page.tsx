"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatBDT, toBengaliNumerals } from "@/lib/utils";
import { AdminPayments } from "./admin-payments";
import { AdminProfit } from "./admin-profit";

interface AdminMetrics {
  totalAUM: number;
  totalMembers: number;
  investmentMembers: number;
  savingsMembers: number;
  totalShares: number;
  pendingPaymentsCount: number;
  monthlyExpected: number;
  currentMonth: string;
  currentMonthCollected: number;
  collectionRate: number;
}

const monthFormat = new Intl.DateTimeFormat("bn-BD", {
  month: "long", year: "numeric", timeZone: "Asia/Dhaka",
});

export default function AdminPage() {
  const router = useRouter();
  const requestedView = useSearchParams().get("view");
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [viewerRole, setViewerRole] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadMetrics = useCallback(async (signal?: AbortSignal) => {
    setLoadError(null);
    try {
      const res = await fetch("/api/v1/admin/metrics", { cache: "no-store", signal });
      if (res.status === 401 || res.status === 403) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "অ্যাডমিন তথ্য লোড করা যায়নি।");
      if (!signal?.aborted) {
        setMetrics(data.metrics);
        setViewerRole(data.viewerRole);
      }
    } catch (error) {
      if (!signal?.aborted) setLoadError(error instanceof Error ? error.message : "অ্যাডমিন তথ্য লোড করা যায়নি।");
    }
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    void loadMetrics(controller.signal);
    return () => controller.abort();
  }, [loadMetrics]);

  if (!metrics) {
    if (loadError) return (
      <main className="mx-auto max-w-xl px-5 py-20">
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900">
          <p>{loadError}</p>
          <Button type="button" onClick={() => void loadMetrics()} className="mt-4">আবার চেষ্টা করুন</Button>
        </div>
      </main>
    );
    return (
      <div role="status" className="flex min-h-[45vh] items-center justify-center">
        <div className="text-center flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-4 border-acs-emerald-800 border-t-transparent motion-safe:animate-spin" />
          <span className="text-sm font-semibold text-slate-600">ড্যাশবোর্ড লোড হচ্ছে...</span>
        </div>
      </div>
    );
  }

  const view = requestedView === "payments" || (requestedView === "profit" && viewerRole === "ADMIN")
    ? requestedView
    : "dashboard";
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
    <main className="mx-auto w-full max-w-[1248px] space-y-5 px-4 py-6 sm:px-6 sm:py-9 lg:px-9">
      <h1 className="text-[29px] leading-tight text-acs-emerald-950 sm:text-4xl">
        {view === "payments" ? "কিস্তি" : view === "profit" ? "লভ্যাংশ" : "ড্যাশবোর্ড"}
      </h1>
      {loadError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
          <p>{loadError}</p>
          <Button type="button" variant="ghost" onClick={() => void loadMetrics()}>আবার চেষ্টা করুন</Button>
        </div>
      )}

      {view === "dashboard" && (
        <section aria-label="প্রধান পরিসংখ্যান" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
          {cards.map(({ label, Icon, value, unit, detail, pending }) => (
            <article key={label} className="min-w-0 rounded-[14px] border border-slate-200 bg-white p-3 last:col-span-2 sm:px-5 sm:py-4 sm:last:col-span-1">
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
      )}

      {view !== "profit" && (
        <div className={view === "dashboard" ? "grid items-start gap-4 lg:grid-cols-[minmax(0,1.95fr)_minmax(0,1fr)]" : undefined}>
          <AdminPayments preview={view === "dashboard"} onDecision={() => void loadMetrics()} />
          {view === "dashboard" && (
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
          )}
        </div>
      )}

      {view === "profit" && <AdminProfit />}
    </main>
  );
}
