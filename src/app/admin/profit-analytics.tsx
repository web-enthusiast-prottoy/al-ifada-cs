"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { dhakaCalendar, type ProfitPeriod, type ProfitReport } from "@/lib/profit-report";
import { toBengaliNumerals } from "@/lib/utils";
import { Skeleton } from "./admin-skeleton";

const monthFormat = new Intl.DateTimeFormat("bn-BD", { month: "long", timeZone: "UTC" });
const shortMonth = new Intl.DateTimeFormat("bn-BD", { month: "short", timeZone: "UTC" });
const compactAmount = new Intl.NumberFormat("bn-BD", { notation: "compact", maximumFractionDigits: 1 });
const taka = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const months = Array.from({ length: 12 }, (_, i) => i + 1);
const field = "h-11 rounded-lg border border-slate-300 bg-white px-2 text-base focus-visible:outline-acs-emerald-800";
const series = [
  { key: "grossProfit", label: "মোট নিট মুনাফা", color: undefined },
  { key: "fundAmount", label: "উন্নয়ন ও ব্যবস্থাপনা তহবিল", color: "bg-acs-gold-600" },
  { key: "memberAmount", label: "সদস্যদের লভ্যাংশ", color: "bg-acs-emerald-800" },
] as const;

function ProfitChart({ report, period }: { report: ProfitReport; period: ProfitPeriod }) {
  const daily = period === "monthly";
  const peak = Math.max(1, ...report.buckets.map((bucket) => bucket.fundAmount + bucket.memberAmount));
  const unit = 10 ** Math.floor(Math.log10(peak));
  const ceiling = Math.ceil(peak / unit) * unit;
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  const label = (number: number) => daily
    ? toBengaliNumerals(number)
    : shortMonth.format(new Date(Date.UTC(2024, number - 1)));

  return (
    <>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">
        {series.slice(1).map(({ key, label: name, color }) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${color}`} aria-hidden="true" />{name}
          </span>
        ))}
      </div>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="লভ্যাংশের চার্ট">
        <div aria-hidden="true" className={`grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-2 py-2 ${daily ? "min-w-[34rem]" : "min-w-[27rem]"}`}>
          <div className="relative h-52 text-right text-[11px] text-slate-600">
            {ticks.map((tick) => (
              <span key={tick} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${(1 - tick) * 100}%` }}>
                ৳{compactAmount.format(tick * ceiling)}
              </span>
            ))}
          </div>
          <div className="relative h-52 border-b border-slate-200">
            {ticks.slice(0, -1).map((tick) => (
              <div key={tick} className="pointer-events-none absolute inset-x-0 border-t border-slate-100" style={{ top: `${(1 - tick) * 100}%` }} />
            ))}
            <div className="relative grid h-full items-end gap-x-1 px-1 sm:gap-x-2" style={{ gridTemplateColumns: `repeat(${report.buckets.length}, minmax(0, 1fr))` }}>
              {report.buckets.map((bucket) => (
                <div key={bucket.number} className="flex h-full flex-col justify-end rounded-t-sm"
                  title={`${label(bucket.number)} · ৳${taka.format(bucket.grossProfit)}`}>
                  <div className="rounded-t-sm bg-acs-emerald-800" style={{ height: `${100 * bucket.memberAmount / ceiling}%` }} />
                  <div className="bg-acs-gold-600" style={{ height: `${100 * bucket.fundAmount / ceiling}%` }} />
                </div>
              ))}
            </div>
          </div>
          <div className="col-start-2 mt-2 grid gap-x-1 px-1 text-center text-[11px] text-slate-600 sm:gap-x-2"
            style={{ gridTemplateColumns: `repeat(${report.buckets.length}, minmax(0, 1fr))` }}>
            {report.buckets.map(({ number }) => (
              <span key={number}>{!daily || number === 1 || number % 5 === 0 ? label(number) : ""}</span>
            ))}
          </div>
        </div>
      </div>
      <details className="rounded-lg border border-slate-200 px-3">
        <summary className="cursor-pointer py-3 font-semibold text-acs-emerald-800">চার্টের হিসাব দেখুন</summary>
        <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {report.buckets.filter(({ grossProfit }) => grossProfit !== 0).map((bucket) => (
            <li key={bucket.number} className="py-3">
              <p className="font-semibold">{daily ? `${label(bucket.number)} তারিখ` : label(bucket.number)}</p>
              <dl className="mt-1 grid gap-x-3 gap-y-1 text-sm sm:grid-cols-3">
                {series.map(({ key, label: name }) => (
                  <div key={key}><dt className="text-slate-600">{name}</dt><dd>৳{taka.format(bucket[key])}</dd></div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

export function ProfitAnalytics({ revision }: { revision: number }) {
  const [initial] = useState(() => dhakaCalendar(new Date()));
  const [period, setPeriod] = useState<ProfitPeriod>("monthly");
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [reload, setReload] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; report: ProfitReport | null } | null>(null);
  const url = `/api/v1/admin/profits/analytics?period=${period}&year=${year}${period === "monthly" ? `&month=${month}` : ""}`;
  const requestKey = `${url}:${revision}:${reload}`;
  const result = loaded?.key === requestKey ? loaded : null;
  const report = result?.report;
  const years = loaded?.report?.years ?? [initial.year];

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const data: ProfitReport = await response.json();
        if (!controller.signal.aborted) setLoaded({ key: requestKey, report: data });
      } catch {
        if (!controller.signal.aborted) setLoaded({ key: requestKey, report: null });
      }
    }
    void load();
    return () => controller.abort();
  }, [requestKey, url]);

  return (
    <section aria-labelledby="profit-analytics-title" className="overflow-hidden rounded-[14px] border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 sm:p-6">
        <h2 id="profit-analytics-title" className="text-[21px] text-acs-emerald-950 sm:text-2xl">লভ্যাংশের পরিসংখ্যান</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-h-11 items-center gap-1 rounded-lg border border-slate-200 p-1" role="group" aria-label="প্রতিবেদনের ধরন">
            {([["monthly", "মাসিক"], ["yearly", "বার্ষিক"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}
                className="min-h-11 rounded-md px-2.5 text-slate-700 hover:bg-slate-50 aria-pressed:bg-acs-emerald-50 aria-pressed:font-semibold aria-pressed:text-acs-emerald-800">
                {label}
              </button>
            ))}
          </div>
          <select aria-label="বছর" value={year} onChange={(event) => setYear(Number(event.target.value))} className={field}>
            {years.map((option) => <option key={option} value={option}>{toBengaliNumerals(option)}</option>)}
          </select>
          {period === "monthly" && (
            <select aria-label="মাস" value={month} onChange={(event) => setMonth(Number(event.target.value))} className={field}>
              {months.map((option) => <option key={option} value={option}>{monthFormat.format(new Date(Date.UTC(2024, option - 1)))}</option>)}
            </select>
          )}
        </div>
      </div>
      <div className="space-y-5 p-4 sm:p-6">
        {!result && (
          <div role="status">
            <span className="sr-only">পরিসংখ্যান লোড হচ্ছে</span>
            <div aria-hidden="true" className="space-y-5 motion-safe:animate-pulse">
              <div className="grid gap-2 sm:grid-cols-3">
                {series.map(({ key }) => (
                  <div key={key} className="space-y-2 rounded-lg border border-slate-100 bg-acs-paper px-3 py-2.5">
                    <Skeleton className="h-4 w-3/4 max-w-32" />
                    <Skeleton className="h-6 w-20" />
                  </div>
                ))}
              </div>
              <div className="grid h-52 grid-cols-8 items-end gap-2 border-b border-slate-100 px-2 sm:gap-4">
                {["h-1/4", "h-2/5", "h-1/3", "h-3/5", "h-2/5", "h-3/4", "h-1/2", "h-2/3"].map((height, index) => (
                  <Skeleton key={index} className={height} />
                ))}
              </div>
            </div>
          </div>
        )}
        {result && !report && (
          <div role="alert" className="text-red-800">
            <p>লভ্যাংশের পরিসংখ্যান লোড করা যায়নি।</p>
            <Button type="button" variant="ghost" onClick={() => setReload((value) => value + 1)}>আবার চেষ্টা করুন</Button>
          </div>
        )}
        {report && (
          <>
            <dl className="grid gap-2 sm:grid-cols-3">
              {series.map(({ key, label }) => (
                <div key={key} className="rounded-lg border border-slate-100 bg-acs-paper px-3 py-2.5">
                  <dt className="text-slate-600">{label}</dt>
                  <dd className="break-words text-xl font-semibold text-acs-emerald-950 sm:text-2xl">৳{taka.format(report.totals[key])}</dd>
                </div>
              ))}
            </dl>
            {report.distributionCount
              ? <ProfitChart report={report} period={period} />
              : <p className="rounded-lg bg-acs-paper p-4 text-slate-600">এই সময়ে কোনো লভ্যাংশ বণ্টন করা হয়নি।</p>}
          </>
        )}
      </div>
    </section>
  );
}
