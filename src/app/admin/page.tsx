"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Sparkles, TrendingUp, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatBDT, toBengaliNumerals } from "@/lib/utils";
import { AdminPayments } from "./admin-payments";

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

  // Profit Distribution Engine State
  const [cycleName, setCycleName] = useState("Q4 2026 ব্যবসায়িক লভ্যাংশ বণ্টন");
  const [grossProfit, setGrossProfit] = useState("100000");
  const [isDistributing, setIsDistributing] = useState(false);
  const [distResult, setDistResult] = useState<string | null>(null);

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

  const handleExecuteProfit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDistResult(null);
    setIsDistributing(true);

    try {
      const res = await fetch("/api/v1/admin/profits/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cycleName,
          totalGrossProfit: grossProfit,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "বণ্টন ব্যর্থ হয়েছে।");

      setDistResult(
        `সফলভাবে ${data.summary.memberCount} জন ইনভেস্টমেন্ট সদস্যের মাঝে মোট ৬০% পুলের ${formatBDT(
          data.summary.distributablePool60
        )} ক্রেডিট হয়েছে (শেয়ার প্রতি ${formatBDT(data.summary.profitPerShare)})!`
      );
      void loadMetrics();
    } catch (err: unknown) {
      if (err instanceof Error) {
        alert(err.message);
      }
    } finally {
      setIsDistributing(false);
    }
  };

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

  const parsedGross = parseFloat(grossProfit) || 0;
  const devCut40 = parsedGross * 0.4;
  const pool60 = parsedGross * 0.6;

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
        {view === "payments" ? "কিস্তি যাচাই" : view === "profit" ? "লভ্যাংশ" : "ড্যাশবোর্ড"}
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

      {view === "profit" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Control Panel */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-5 h-5 text-acs-gold-700" />
              <h3 className="text-lg font-normal text-acs-slate-900">শরীয়াহসম্মত ৪০/৬০ লভ্যাংশ বণ্টন ইঞ্জিন</h3>
            </div>
            <p className="text-xs text-slate-500 mb-6">
              প্রতিষ্ঠানের অর্জিত মোট নীট মুনাফা প্রদান করলে স্বয়ংক্রিয়ভাবে ৪০% উন্নয়ন ফান্ড এবং ৬০%
              শেয়ারহোল্ডার পুলে বিভক্ত হয়ে সকল ইনভেস্টমেন্ট সদস্যের অ্যাকাউন্টে ক্রেডিট হবে।
            </p>

            {distResult && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs font-semibold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />
                <span>{distResult}</span>
              </div>
            )}

            <form onSubmit={handleExecuteProfit} className="space-y-5">
              <Input
                label="লভ্যাংশ বণ্টন চক্রের শিরোনাম"
                placeholder="যেমন: চতুর্থ প্রান্তিক ২০২৬ লভ্যাংশ বণ্টন"
                value={cycleName}
                onChange={(e) => setCycleName(e.target.value)}
                required
              />

              <Input
                label="মোট অর্জিত ব্যবসায়িক নীট মুনাফা (টাকা)"
                type="number"
                placeholder="যেমন: 100000"
                value={grossProfit}
                onChange={(e) => setGrossProfit(e.target.value)}
                required
              />

              <Button type="submit" variant="gold" size="lg" className="w-full font-bold gap-2" isLoading={isDistributing}>
                <Sparkles className="w-4 h-4 text-acs-emerald-950" />
                <span>৪০/৬০ নীতিতে লভ্যাংশ কার্যকর করুন</span>
              </Button>
            </form>
          </div>

          {/* Live Calculation Preview Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-acs-emerald-950 text-white p-6 rounded-2xl border border-acs-gold-500/40 space-y-4">
              <h4 className="text-sm font-normal text-acs-gold-400 uppercase tracking-wider">
                লাইভ প্রিভিউ ও ফর্মুলা
              </h4>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between p-3 rounded-lg bg-white/10 border border-white/10">
                  <span className="text-slate-300">মোট ঘোষিত মুনাফা:</span>
                  <strong className="text-white  text-sm">{formatBDT(parsedGross)}</strong>
                </div>

                <div className="flex justify-between p-3 rounded-lg bg-white/10 border border-white/10">
                  <span className="text-slate-300">উন্নয়ন ও ব্যবস্থাপনা ফান্ড (৪০%):</span>
                  <strong className="text-acs-gold-400  text-sm">{formatBDT(devCut40)}</strong>
                </div>

                <div className="flex justify-between p-3 rounded-lg bg-white/10 border border-white/10">
                  <span className="text-slate-300">শেয়ারহোল্ডার বণ্টন পুল (৬০%):</span>
                  <strong className="text-emerald-400  text-sm">{formatBDT(pool60)}</strong>
                </div>

                <div className="pt-2 border-t border-white/10 text-slate-300 text-sm leading-relaxed">
                  সদস্যরা তাদের সক্রিয় শেয়ারের সংখ্যা অনুযায়ী সরাসরি লভ্যাংশ পেয়ে যাবেন এবং তাঁদের ড্যাশবোর্ডে
                  “Return on Spent” হালনাগাদ হবে।
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
