"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Wallet,
  Users,
  TrendingUp,
  Percent,
  Calendar,
  LogOut,
  Sparkles,
  Search,
  Building,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { formatBDT, formatDate, toBengaliNumerals } from "@/lib/utils";

interface AdminMetrics {
  totalAUM: number;
  totalMembers: number;
  investmentMembers: number;
  savingsMembers: number;
  totalShares: number;
  pendingPaymentsCount: number;
  monthlyExpected: number;
  currentMonthCollected: number;
  collectionRate: number;
  totalBusinessCapital: number;
}

interface PendingPayment {
  id: string;
  memberId: string;
  installmentMonth: string;
  amount: number;
  paymentMethod: string;
  transactionId: string | null;
  senderAccount: string | null;
  submittedAt: string;
  member: {
    id: string;
    memberId: string;
    fullName: string;
    phone: string;
    passbookNumber: string | null;
    activeShares: number;
    fundType: string;
  };
}

export default function AdminPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [viewerRole, setViewerRole] = useState<string | null>(null);
  const [pendingQueue, setPendingQueue] = useState<PendingPayment[]>([]);
  const [activeTab, setActiveTab] = useState<"verification" | "profit">("verification");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  // Profit Distribution Engine State
  const [cycleName, setCycleName] = useState("Q4 2026 ব্যবসায়িক লভ্যাংশ বণ্টন");
  const [grossProfit, setGrossProfit] = useState("100000");
  const [isDistributing, setIsDistributing] = useState(false);
  const [distResult, setDistResult] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [paymentActionError, setPaymentActionError] = useState<string | null>(null);

  const loadMetrics = async () => {
    try {
      const res = await fetch("/api/v1/admin/metrics");
      if (res.status === 401 || res.status === 403) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "অ্যাডমিন তথ্য লোড করা যায়নি।");
      if (data.success) {
        setMetrics(data.metrics);
        setViewerRole(data.viewerRole);
      }
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "অ্যাডমিন তথ্য লোড করা যায়নি।");
    }
  };

  const loadPendingQueue = async () => {
    try {
      const res = await fetch("/api/v1/admin/payments/pending");
      const data = await res.json();
      if (data.success) setPendingQueue(data.pendingPayments || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadMetrics();
    loadPendingQueue();
  }, []);

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      const response = await fetch("/api/v1/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      router.replace("/login");
    } catch {
      setLogoutError("লগআউট করা যায়নি। আবার চেষ্টা করুন।");
    }
  };

  const handleVerify = async (paymentId: string) => {
    setPaymentActionError(null);
    setProcessingId(paymentId);
    try {
      const res = await fetch(`/api/v1/admin/payments/${paymentId}/verify`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        void loadPendingQueue();
        throw new Error(data.error || "পেমেন্ট অনুমোদন করা যায়নি।");
      }
      if (data.success) {
        loadMetrics();
        loadPendingQueue();
      }
    } catch (e) {
      setPaymentActionError(e instanceof Error ? e.message : "পেমেন্ট অনুমোদন করা যায়নি।");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (paymentId: string) => {
    const reason = prompt("পেমেন্ট বাতিলের কারণ লিখুন:", "ট্রানজেকশন আইডিতে অমিল পাওয়া গেছে।");
    if (!reason) return;

    setPaymentActionError(null);
    setProcessingId(paymentId);
    try {
      const res = await fetch(`/api/v1/admin/payments/${paymentId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        void loadPendingQueue();
        throw new Error(data.error || "পেমেন্ট বাতিল করা যায়নি।");
      }
      if (data.success) {
        loadMetrics();
        loadPendingQueue();
      }
    } catch (e) {
      setPaymentActionError(e instanceof Error ? e.message : "পেমেন্ট বাতিল করা যায়নি।");
    } finally {
      setProcessingId(null);
    }
  };

  const handleExecuteProfit = async (e: React.FormEvent) => {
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
      loadMetrics();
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
          <Button type="button" onClick={() => { setLoadError(null); void loadMetrics(); }} className="mt-4">আবার চেষ্টা করুন</Button>
        </div>
      </main>
    );
    return (
      <div className="min-h-screen bg-acs-paper flex items-center justify-center">
        <div className="text-center flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-acs-gold-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-semibold text-slate-600">অ্যাডমিন কমান্ড সেন্টার লোড হচ্ছে...</span>
        </div>
      </div>
    );
  }

  const parsedGross = parseFloat(grossProfit) || 0;
  const devCut40 = parsedGross * 0.4;
  const pool60 = parsedGross * 0.6;

  return (
    <div className="min-h-screen bg-acs-paper flex flex-col">
      {/* Admin Header */}
      <header className="bg-acs-emerald-950 text-white border-b-2 border-acs-gold-600 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-acs-gold-500 shadow flex-shrink-0">
              <Image src="/brand/acs_logo.jpg" alt="ACS Logo" fill sizes="40px" className="object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base text-white">আল-ইফাদা নির্বাহী অ্যাডমিন প্যানেল</span>
                <span className="text-sm bg-acs-gold-600 text-acs-emerald-950 px-2 py-0.5 rounded font-bold uppercase">
                  পরিচালনা পরিষদ
                </span>
              </div>
              <span className="text-xs text-acs-gold-400">শরিয়াহভিত্তিক অর্থ ব্যবস্থাপনা ও লেনদেন যাচাইকরণ ডেস্ক</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/" className="text-xs text-slate-300 hover:text-white hidden sm:inline">
              পাবলিক ওয়েবসাইট
            </Link>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg bg-red-800/80 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>লগআউট</span>
            </button>
          </div>
        </div>
      </header>
      {logoutError && <p role="alert" className="mx-auto w-full max-w-7xl px-4 pt-3 text-red-800">{logoutError}</p>}

      {/* Main Admin Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full space-y-8">
        {/* EXECUTIVE METRICS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="মোট পুঞ্জীভূত আমানত (AUM)"
            value={formatBDT(metrics.totalAUM)}
            subtitle={`মোট সক্রিয় শেয়ার: ${toBengaliNumerals(metrics.totalShares)} টি`}
            icon={<Wallet className="w-5 h-5" />}
          />

          <StatCard
            title="চলতি মাসের কিস্তি আদায় (১-১০)"
            value={`${toBengaliNumerals(metrics.collectionRate)}%`}
            subtitle={`আদায়: ${formatBDT(metrics.currentMonthCollected)} / ${formatBDT(metrics.monthlyExpected)}`}
            icon={<Calendar className="w-5 h-5" />}
          />

          <StatCard
            title="অপেক্ষমাণ পেমেন্ট ভেরিফিকেশন"
            value={`${toBengaliNumerals(pendingQueue.length)} টি`}
            subtitle="সদস্যদের জমাকৃত রসিদ যাচাই"
            icon={<Clock className="w-5 h-5 text-amber-600" />}
          />

          <StatCard
            title="মোট সক্রিয় সদস্য"
            value={`${toBengaliNumerals(metrics.totalMembers)} জন`}
            subtitle={`ইনভেস্টমেন্ট: ${toBengaliNumerals(metrics.investmentMembers)} | সেভিংস: ${toBengaliNumerals(metrics.savingsMembers)}`}
            icon={<Users className="w-5 h-5" />}
          />
        </div>

        {/* ADMIN SECTION TABS */}
        <div className="flex overflow-x-auto border-b border-slate-200 gap-4 text-sm font-semibold">
          <button
            onClick={() => setActiveTab("verification")}
            className={`pb-3 px-2 border-b-2 flex items-center gap-2 cursor-pointer ${
              activeTab === "verification"
                ? "border-acs-emerald-800 text-acs-emerald-950 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>পেমেন্ট ভেরিফিকেশন ডেস্ক ({toBengaliNumerals(pendingQueue.length)})</span>
          </button>

          <button
            onClick={() => setActiveTab("profit")}
            className={`pb-3 px-2 border-b-2 flex items-center gap-2 cursor-pointer ${
              activeTab === "profit"
                ? "border-acs-emerald-800 text-acs-emerald-950 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>৪০/৬০ লভ্যাংশ বণ্টন ইঞ্জিন</span>
          </button>
          <Link href="/admin/qard" className="flex min-h-11 shrink-0 items-center gap-2 px-2 text-acs-emerald-800 hover:underline">
            সুদমুক্ত ঋণের আবেদন
          </Link>
          {viewerRole === "ADMIN" && (
            <Link href="/admin/settings" className="flex min-h-11 shrink-0 items-center gap-2 px-2 text-acs-emerald-800 hover:underline">
              পোর্টালের সেটিংস
            </Link>
          )}
        </div>

        {/* TAB 1: PAYMENT VERIFICATION QUEUE */}
        {activeTab === "verification" && (
          <div className="space-y-4">
            {paymentActionError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{paymentActionError}</p>}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-normal text-acs-slate-900">সদস্যদের কিস্তি জমা যাচাইকরণ কিউ</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    সদস্যদের বিকাশ/নগদ/ব্যাংক পেমেন্ট যাচাই করে অনুমোদন দিলে ডিজিটাল পাস-বইয়ে স্বয়ংক্রিয়ভাবে ক্রেডিট হবে।
                  </p>
                </div>
                <Badge variant={pendingQueue.length > 0 ? "warning" : "success"}>
                  {pendingQueue.length > 0 ? `${toBengaliNumerals(pendingQueue.length)} টি অপেক্ষমাণ` : "সব যাচাইকৃত"}
                </Badge>
              </div>

              {pendingQueue.length === 0 ? (
                <div className="py-16 text-center text-slate-500 text-sm">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                  <p className="font-semibold text-slate-700">কোন অপেক্ষমাণ পেমেন্ট নেই!</p>
                  <p className="text-xs text-slate-500 mt-1">সকল সদস্যের কিস্তি সফলভাবে যাচাই ও ক্রেডিট করা হয়েছে।</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-acs-paper text-slate-700 text-xs uppercase font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">জমার সময়</th>
                        <th className="py-3 px-4">সদস্যের তথ্য</th>
                        <th className="py-3 px-4">কিস্তির মাস</th>
                        <th className="py-3 px-4">পেমেন্ট মেথড</th>
                        <th className="py-3 px-4">TrxID / অ্যাকাউন্ট</th>
                        <th className="py-3 px-4 text-right">টাকার পরিমাণ (৳)</th>
                        <th className="py-3 px-4 text-center">যাচাইকরণ অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pendingQueue.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4  text-xs text-slate-500">
                            {formatDate(p.submittedAt)}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-900 block">{p.member.fullName}</span>
                            <span className="text-xs text-slate-500 ">
                              {p.member.memberId} ({p.member.phone})
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">{p.installmentMonth}</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-700 border">
                              {p.paymentMethod}
                            </span>
                          </td>
                          <td className="py-3.5 px-4  text-xs">
                            <strong className="text-slate-900 block">{p.transactionId || "সরাসরি ক্যাশ"}</strong>
                            {p.senderAccount && <span className="text-slate-500">{p.senderAccount}</span>}
                          </td>
                          <td className="py-3.5 px-4 text-right font-extrabold text-acs-emerald-800  text-base">
                            {formatBDT(p.amount)}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={processingId === p.id}
                                onClick={() => handleVerify(p.id)}
                                className="text-xs py-1.5 px-3 min-h-[34px]"
                              >
                                অনুমোদন ও স্বাক্ষর
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={processingId === p.id}
                                onClick={() => handleReject(p.id)}
                                className="text-xs py-1.5 px-2.5 min-h-[34px] text-red-600 border-red-200 hover:bg-red-50"
                              >
                                বাতিল
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: 40/60 PROFIT DISTRIBUTION ENGINE */}
        {activeTab === "profit" && (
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
    </div>
  );
}
