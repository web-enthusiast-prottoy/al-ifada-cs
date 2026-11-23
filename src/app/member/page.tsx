"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  LogOut,
  ArrowRight,
  Wallet,
  Calendar,
  Layers,
  CreditCard,
  Shield,
  TrendingUp,
  CheckCircle2,
  Clock,
  Printer,
  Check,
  FileText,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatBDT, toBengaliNumerals } from "@/lib/utils";

type View = "overview" | "passbook" | "payments" | "returns" | "qard";
type PaymentStatus = "PENDING" | "VERIFIED" | "REJECTED";

interface Member {
  memberId: string;
  fullName: string;
  fundType: "SAVINGS" | "INVESTMENT";
  activeShares: number;
  monthlyCommitment: number;
  passbookNumber: string | null;
  joinedDate: string;
  status: string;
}

interface Metrics {
  totalAccumulatedSavings: number;
  currentMonthStatus: "PAID" | "PENDING" | "REJECTED" | "DUE";
  currentMonthPayment: { submittedAt: string; rejectionReason: string | null } | null;
  totalProfitEarned: number;
  qardStatus: {
    isEligible: boolean;
    monthsActive: number;
    monthsRequired: number;
    maxBorrowingLimit: number;
  };
}

interface DashboardData {
  member: Member;
  access?: string;
  metrics?: Metrics;
}

interface Payment {
  id: string;
  installmentMonth: string;
  amount: number;
  paymentMethod: string;
  status: PaymentStatus;
  submittedAt: string;
  rejectionReason: string | null;
}

interface PassbookEntry {
  id: string;
  entryDate: string;
  particulars: string;
  depositAmount: number;
  withdrawalAmount: number;
  runningBalance: number;
}

interface ProfitCredit {
  id: string;
  creditedAt: string;
  profitAmount: number;
  shareCount: number;
  distribution: { cycleName: string };
}

const paymentUnderReview = "কিস্তির তথ্য পাওয়া গেছে। যাচাই চলছে।";

const views: { id: View; label: string }[] = [
  { id: "overview", label: "মূল পাতা" },
  { id: "passbook", label: "ডিজিটাল পাসবই" },
  { id: "payments", label: "কিস্তি ও লেনদেন" },
  { id: "returns", label: "মুনাফার হিসাব" },
  { id: "qard", label: "সুদমুক্ত ঋণ" },
];

function paymentLabel(status: PaymentStatus) {
  return status === "VERIFIED" ? "অনুমোদিত" : status === "PENDING" ? "যাচাই চলছে" : "বাতিল";
}

function formatMemberDate(value: string) {
  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(new Date(value));
}

function formatInstallmentMonth(value: string) {
  const [year, month] = value.split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) return value;
  return new Intl.DateTimeFormat("bn-BD", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(new Date(Date.UTC(year, month - 1, 1, 12)));
}

function StatusBadge({ status }: { status: Metrics["currentMonthStatus"] | PaymentStatus }) {
  const isPaid = status === "PAID" || status === "VERIFIED";
  const isPending = status === "PENDING";

  const label =
    status === "PAID"
      ? "পরিশোধিত"
      : status === "VERIFIED"
      ? "অনুমোদিত"
      : status === "PENDING"
      ? "যাচাই চলছে"
      : status === "REJECTED"
      ? "বাতিল হয়েছে"
      : "বাকি আছে";

  const style = isPaid
    ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
    : isPending
    ? "bg-amber-50 text-amber-900 border border-amber-300"
    : "bg-red-50 text-red-800 border border-red-200";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${style}`}>
      {isPaid ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
      ) : isPending ? (
        <Clock className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
      ) : (
        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-700" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

function ErrorPanel({ retry, message = "তথ্য লোড করা যায়নি।" }: { retry: () => void; message?: string }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-900">
      <p>{message}</p>
      <Button type="button" variant="outline" size="sm" onClick={retry} className="mt-3">
        আবার চেষ্টা করুন
      </Button>
    </div>
  );
}

function EmptyPanel({ message }: { message: string }) {
  return <p className="rounded-xl border border-slate-200 bg-white p-6 text-slate-600">{message}</p>;
}

function PassbookVerified() {
  return (
    <span className="inline-flex items-center gap-1 text-sm text-acs-emerald-800">
      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      যাচাইকৃত
    </span>
  );
}

export default function MemberDashboard() {
  const router = useRouter();
  const [view, setView] = useState<View>("overview");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [passbook, setPassbook] = useState<PassbookEntry[]>([]);
  const [profits, setProfits] = useState<ProfitCredit[]>([]);
  const [detailErrors, setDetailErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [nidNumber, setNidNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [nidError, setNidError] = useState<string | null>(null);
  const [nidBusy, setNidBusy] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("BKASH");
  const [transactionId, setTransactionId] = useState("");
  const [senderAccount, setSenderAccount] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [installmentMonth, setInstallmentMonth] = useState(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit" }).format(new Date())
  );
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null);
  const [paymentBusy, setPaymentBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/v1/member/dashboard", { cache: "no-store" });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/admin");
        return;
      }
      if (!response.ok) throw new Error("সদস্য তথ্য লোড করা যায়নি।");
      const data: DashboardData = await response.json();
      setDashboard(data);
      if (data.access || !data.metrics) return;

      const paths = ["payments", "passbook", "returns"] as const;
      const results = await Promise.allSettled(
        paths.map(async (path) => {
          const res = await fetch(`/api/v1/member/${path}`, { cache: "no-store" });
          if (!res.ok) throw new Error(path);
          return res.json();
        })
      );
      const failures: string[] = [];
      results.forEach((result, index) => {
        const path = paths[index];
        if (result.status === "rejected") {
          failures.push(path);
        } else if (path === "payments") {
          setPayments(result.value.payments ?? []);
        } else if (path === "passbook") {
          setPassbook(result.value.entries ?? []);
        } else {
          setProfits(result.value.history ?? []);
        }
      });
      setDetailErrors(failures);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "সদস্য তথ্য লোড করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const syncView = () => {
      const candidate = new URLSearchParams(window.location.search).get("view");
      setView(views.some((item) => item.id === candidate) ? (candidate as View) : "overview");
    };
    syncView();
    window.addEventListener("popstate", syncView);
    return () => window.removeEventListener("popstate", syncView);
  }, []);

  const changeView = (next: View) => {
    window.history.pushState(null, "", next === "overview" ? "/member" : `/member?view=${next}`);
    setView(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const logout = async () => {
    setLogoutError(null);
    try {
      const response = await fetch("/api/v1/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      router.replace("/login");
    } catch {
      setLogoutError("লগআউট করা যায়নি। আবার চেষ্টা করুন।");
    }
  };

  const submitNid = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNidError(null);
    setNidBusy(true);
    try {
      const response = await fetch("/api/v1/member/nid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nidNumber, dateOfBirth }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "NID ভেরিফাই করা সম্ভব হয়নি। দয়া করে আবার চেষ্টা করুন।");
      setNidNumber("");
      setDateOfBirth("");
      await load();
    } catch (cause) {
      setNidError(cause instanceof Error ? cause.message : "NID ভেরিফিকেশনে সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।");
    } finally {
      setNidBusy(false);
    }
  };

  const submitPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPaymentError(null);
    setPaymentSuccess(null);
    setPaymentBusy(true);
    try {
      const response = await fetch("/api/v1/member/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          installmentMonth,
          amount: Number(paymentAmount),
          paymentMethod,
          transactionId,
          senderAccount,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "কিস্তির তথ্য সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
      setTransactionId("");
      setSenderAccount("");
      setPaymentAmount("");
      setPaymentSuccess(paymentUnderReview);
      await load();
    } catch (cause) {
      setPaymentError(cause instanceof Error ? cause.message : "কিস্তির তথ্য সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setPaymentBusy(false);
    }
  };

  if (loading && !dashboard) {
    return (
      <div className="min-h-screen bg-acs-paper" aria-busy="true">
        <div className="h-[92px] w-full bg-acs-emerald-950" />
        <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8">
          <div className="h-8 w-60 rounded bg-slate-200 motion-safe:animate-pulse" />
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.18fr_.82fr]">
            <div className="h-60 rounded-xl bg-acs-emerald-900/20 motion-safe:animate-pulse" />
            <div className="h-60 rounded-xl bg-slate-200 motion-safe:animate-pulse" />
          </div>
          <div className="mt-6 h-64 rounded-xl bg-slate-100 motion-safe:animate-pulse" />
          <p className="mt-5 text-sm text-slate-700">হিসাবের তথ্য লোড হচ্ছে...</p>
        </main>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="min-h-screen bg-acs-paper">
        <div className="h-[92px] w-full bg-acs-emerald-950" />
        <main className="mx-auto max-w-xl px-5 py-20">
          <ErrorPanel retry={() => void load()} message={error ?? undefined} />
        </main>
      </div>
    );
  }

  const { member, metrics } = dashboard;
  const isPassbookView = view === "passbook" && !dashboard.access && Boolean(metrics);
  const passbookEntries = isPassbookView ? [...passbook].reverse() : [];
  const currentMonth = new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const recent = [
    ...payments.map((payment) => ({
      id: payment.id,
      date: payment.submittedAt,
      title: `${formatInstallmentMonth(payment.installmentMonth)} কিস্তি`,
      detail: payment.paymentMethod,
      amount: payment.amount,
      status: paymentLabel(payment.status),
    })),
    ...profits.map((profit) => ({
      id: profit.id,
      date: profit.creditedAt,
      title: profit.distribution.cycleName,
      detail: `${toBengaliNumerals(profit.shareCount)}টি শেয়ার`,
      amount: profit.profitAmount,
      status: "অ্যাকাউন্টে যোগ হয়েছে",
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  return (
    <div className={`min-h-screen bg-acs-paper text-slate-800 ${isPassbookView ? "print:min-h-0 print:bg-white" : ""}`}>
      {/* Sovereign Ledger Header Band */}
      <header className={`border-b border-acs-emerald-900/40 bg-acs-emerald-950 text-white shadow-sm ${isPassbookView ? "print:hidden" : ""}`}>
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-3 rounded focus-visible:outline-2">
            <Image
              src="/brand/bengali_cooperative_savings_emblem.png"
              alt="ACS Emblem"
              width={44}
              height={44}
              priority
              className="h-10 w-10 shrink-0 object-contain"
            />
            <span className="font-heading text-sm leading-tight text-acs-gold-400 sm:text-base">
              আল-ইফাদা
              <br />
              কো-অপারেটিভ সেভিংস
            </span>
          </Link>
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <div className="hidden text-right sm:block">
              <span className="block max-w-52 truncate text-sm font-semibold text-white">{member.fullName}</span>
              <span className="text-xs text-acs-emerald-100">মেম্বার আইডি: {member.memberId}</span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-3 text-sm text-acs-emerald-100 transition-colors motion-reduce:transition-none hover:bg-white/10 hover:text-white"
              aria-label="লগআউট"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">লগআউট</span>
            </button>
          </div>
        </div>

        {/* Heritage Gold Divider Rule */}
        <div className="h-[3px] bg-acs-gold-600" aria-hidden="true" />

        {/* Passbook Spine Tab Navigation */}
        {!dashboard.access && (
          <nav aria-label="সদস্য পোর্টাল" className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-5 sm:px-8">
            {views
              .filter((item) => item.id !== "returns" || member.fundType === "INVESTMENT")
              .map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => changeView(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`min-h-11 shrink-0 border-b-[3px] px-4 py-2.5 text-sm font-semibold transition-colors motion-reduce:transition-none ${
                      active
                        ? "border-acs-gold-500 text-white"
                        : "border-transparent text-acs-emerald-100 hover:border-acs-gold-700/60 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
          </nav>
        )}
      </header>

      {logoutError && (
        <div role="alert" className={`mx-auto max-w-5xl px-5 pt-3 text-sm text-red-800 ${isPassbookView ? "print:hidden" : ""}`}>
          {logoutError}
        </div>
      )}

      {dashboard.access || !metrics ? (
        <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
          <div className="rounded-xl border border-slate-200 bg-white p-7 sm:p-10 shadow-sm">
            <h1 className="text-2xl text-acs-emerald-950 sm:text-3xl">সদস্য হিসাব বর্তমানে সক্রিয় নয়</h1>
            <p className="mt-3 text-slate-700">অ্যাকাউন্টের অবস্থা ও বিস্তারিত জানতে ACS কার্যালয়ে যোগাযোগ করুন।</p>
            <div className="mt-7 border-t border-slate-200 pt-5 text-slate-700">
              <p>
                মেম্বার আইডি: <strong className="ml-2 text-acs-emerald-950">{member.memberId}</strong>
              </p>
              {member.passbookNumber && (
                <p className="mt-2">
                  পাসবই নম্বর: <strong className="ml-2 text-acs-emerald-950">{member.passbookNumber}</strong>
                </p>
              )}
            </div>
          </div>
        </main>
      ) : (
        <main className={`mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10 ${isPassbookView ? "print:max-w-none print:p-0" : ""}`}>
          {/* Accessible screen-reader heading */}
          <h1 className="sr-only">
            {view === "overview" ? "আপনার অ্যাকাউন্টের বিবরণ" : views.find((item) => item.id === view)?.label} - {member.fullName}
          </h1>

          {/* NID Verification Alert */}
          {member.status === "PENDING" && (
            <section
              className={`mb-7 rounded-xl border border-amber-300 bg-white p-6 shadow-sm sm:p-7 ${isPassbookView ? "print:hidden" : ""}`}
              aria-labelledby="nid-heading"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="nid-heading" className="text-xl text-acs-emerald-950 sm:text-2xl">
                    জাতীয় পরিচয়পত্র (NID) ভেরিফিকেশন বাকি
                  </h2>
                  <p className="mt-2 text-sm text-slate-700">
                    আপনার NID নম্বর ও জন্মতারিখ দিয়ে অ্যাকাউন্টটি ভেরিফাই করে নিন। ভেরিফিকেশন শেষ হলে কিস্তির টাকা জমা দিতে পারবেন।
                  </p>
                </div>
                <span className="rounded-md border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                  অসম্পূর্ণ
                </span>
              </div>
              <form onSubmit={submitNid} className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <Input
                  id="nid-number"
                  label="জাতীয় পরিচয়পত্র নম্বর (NID)"
                  inputMode="numeric"
                  autoComplete="off"
                  value={nidNumber}
                  onChange={(event) => setNidNumber(event.target.value)}
                  required
                />
                <Input
                  id="nid-birth-date"
                  label="জন্মতারিখ (NID অনুযায়ী)"
                  type="date"
                  value={dateOfBirth}
                  onChange={(event) => setDateOfBirth(event.target.value)}
                  required
                />
                <Button type="submit" variant="primary" disabled={nidBusy} className="min-h-11">
                  {nidBusy ? "যাচাই করা হচ্ছে..." : "ভেরিফাই করুন"}
                </Button>
              </form>
              {nidError && (
                <p role="alert" className="mt-4 text-sm text-red-800">
                  {nidError}
                </p>
              )}
            </section>
          )}

          {/* VIEW: OVERVIEW */}
          {view === "overview" && (
            <div className="space-y-6">
              {/* Top Row: Passbook Cover Card + Current Month Window */}
              <div className="grid gap-5 lg:grid-cols-[1.18fr_.82fr] items-stretch">
                {/* Passbook Savings Card */}
                <section className="rounded-xl border border-acs-emerald-900 bg-acs-emerald-950 p-6 text-white shadow-sm sm:p-7 flex flex-col justify-between">
                  {/* Balance Display */}
                  <div>
                    <div className="flex items-center gap-2 text-sm text-acs-emerald-200">
                      <Wallet className="h-4 w-4 text-acs-gold-400" aria-hidden="true" />
                      <span>বর্তমান ব্যালেন্স</span>
                    </div>
                    <p className="mt-2 break-words font-english text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                      {formatBDT(metrics.totalAccumulatedSavings)}
                    </p>
                  </div>

                  {/* Micro-Stats Grid */}
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-white/15 bg-white/[0.06] p-3.5 sm:p-4">
                      <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-acs-emerald-100">
                        <Shield className="h-4 w-4 shrink-0 text-acs-gold-400" aria-hidden="true" />
                        <span>ফান্ডের ধরন</span>
                      </span>
                      <p className="mt-2 text-sm sm:text-base font-semibold text-white">
                        {member.fundType === "INVESTMENT" ? "ইনভেস্টমেন্ট ফান্ড" : "সেভিংস ফান্ড"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/15 bg-white/[0.06] p-3.5 sm:p-4">
                      <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-acs-emerald-100">
                        <Layers className="h-4 w-4 shrink-0 text-acs-gold-400" aria-hidden="true" />
                        <span>শেয়ার সংখ্যা</span>
                      </span>
                      <p className="mt-2 text-sm sm:text-base font-semibold text-white">
                        {toBengaliNumerals(member.activeShares)}টি শেয়ার
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/15 bg-white/[0.06] p-3.5 sm:p-4">
                      {member.fundType === "INVESTMENT" ? (
                        <>
                          <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-acs-emerald-100">
                            <TrendingUp className="h-4 w-4 shrink-0 text-acs-gold-400" aria-hidden="true" />
                            <span>অর্জিত মুনাফা</span>
                          </span>
                          <p className="mt-2 font-english text-sm sm:text-base font-bold text-acs-gold-300">
                            {formatBDT(metrics.totalProfitEarned)}
                          </p>
                        </>
                      ) : (
                        <>
                          <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-acs-emerald-100">
                            <CreditCard className="h-4 w-4 shrink-0 text-acs-gold-400" aria-hidden="true" />
                            <span>মাসিক কিস্তি</span>
                          </span>
                          <p className="mt-2 font-english text-sm sm:text-base font-bold text-white">
                            {formatBDT(member.monthlyCommitment)}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </section>

                {/* Current Month Window Card (Modernized & Professional) */}
                <section className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-7">
                  <div>
                    {/* Header: Title + Status Badge */}
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-acs-emerald-100 bg-acs-emerald-50 text-acs-emerald-800">
                          <Calendar className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <h2 className="text-base font-semibold text-slate-900 leading-tight">চলতি মাসের কিস্তি</h2>
                          <p className="mt-0.5 text-xs text-slate-500">{currentMonth}</p>
                        </div>
                      </div>
                      <StatusBadge status={metrics.currentMonthStatus} />
                    </div>

                    {/* Elevated Amount & Status Display Panel */}
                    <div
                      className={`mt-4 rounded-xl border p-4 sm:p-5 ${
                        metrics.currentMonthStatus === "PAID"
                          ? "border-emerald-200 bg-emerald-50/60"
                          : metrics.currentMonthStatus === "PENDING"
                          ? "border-amber-200 bg-amber-50/60"
                          : metrics.currentMonthStatus === "REJECTED"
                          ? "border-red-200 bg-red-50/60"
                          : "border-slate-200 bg-slate-50/80"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-600">
                          {metrics.currentMonthStatus === "PAID"
                            ? "পরিশোধিত কিস্তির পরিমাণ"
                            : metrics.currentMonthStatus === "PENDING"
                            ? "যাচাইাধীন কিস্তির পরিমাণ"
                            : "নির্ধারিত কিস্তির পরিমাণ"}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          {toBengaliNumerals(member.activeShares)}টি শেয়ার
                        </span>
                      </div>

                      <p className="mt-1.5 font-english text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                        {formatBDT(member.monthlyCommitment)}
                      </p>

                      <div className="mt-3 flex items-start gap-2 border-t border-slate-200/60 pt-3 text-xs sm:text-sm leading-relaxed">
                        {metrics.currentMonthStatus === "PAID" ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
                            <span className="font-medium text-emerald-900">
                              এই মাসের কিস্তি পাসবইয়ে যোগ হয়েছে।
                            </span>
                          </>
                        ) : metrics.currentMonthStatus === "PENDING" ? (
                          <>
                            <Clock className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
                            <span className="font-medium text-amber-900">
                              {paymentUnderReview}
                            </span>
                          </>
                        ) : metrics.currentMonthStatus === "REJECTED" ? (
                          <>
                            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                            <span className="font-medium text-red-900">
                              কিস্তি অনুমোদন হয়নি। কারণ জানতে লেনদেনের বিবরণ দেখুন।
                            </span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" aria-hidden="true" />
                            <span className="text-slate-700">
                              এই মাসের কিস্তি এখনও জমা দেওয়া হয়নি। প্রতি মাসের ১ থেকে ১০ তারিখের মধ্যে পরিশোধ করুন।
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Footer Meta & Actions */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>জমার সময়: প্রতি মাসের ১ থেকে ১০ তারিখ</span>
                    </span>
                    <div className="flex items-center gap-3">
                      {metrics.currentMonthStatus !== "PAID" && member.status === "ACTIVE" && (
                        <Button type="button" variant="primary" size="sm" onClick={() => changeView("payments")}>
                          কিস্তি জমা দিন
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() => changeView("payments")}
                        className="text-xs font-semibold text-acs-emerald-800 hover:text-acs-emerald-950 hover:underline"
                      >
                        লেনদেনের ইতিহাস
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              {/* Recent Ledger Table Preview */}
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                  <h2 className="text-lg text-acs-emerald-950 sm:text-xl">সাম্প্রতিক লেনদেন</h2>
                  <button
                    type="button"
                    onClick={() => changeView("passbook")}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-acs-emerald-800 hover:underline"
                  >
                    <span>সম্পূর্ণ পাসবই দেখুন</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {detailErrors.length > 0 && (
                  <div className="p-5">
                    <ErrorPanel retry={() => void load()} message="কিছু লেনদেন লোড করা যায়নি।" />
                  </div>
                )}

                {recent.length === 0 ? (
                  <p className="p-6 text-sm text-slate-600">
                    এখনও কোনো লেনদেন সম্পন্ন হয়নি। কিস্তি জমা বা মুনাফা পেলে এখানে দেখতে পাবেন।
                  </p>
                ) : (
                  <>
                    <div className="hidden md:block">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-acs-paper text-xs font-semibold uppercase tracking-wider text-slate-600">
                          <tr>
                            <th className="px-6 py-3">তারিখ</th>
                            <th className="px-6 py-3">বিবরণ</th>
                            <th className="px-6 py-3 text-right">টাকার পরিমাণ</th>
                            <th className="px-6 py-3 text-right">স্ট্যাটাস</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recent.map((item) => (
                            <tr key={item.id} className="hover:bg-acs-paper/60">
                              <td className="px-6 py-4 whitespace-nowrap text-slate-600">
                                <span className="inline-flex items-center gap-1.5">
                                  <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                  <span>{formatMemberDate(item.date)}</span>
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <strong className="block text-slate-900">{item.title}</strong>
                                <span className="text-xs text-slate-500">{item.detail}</span>
                              </td>
                              <td className="px-6 py-4 text-right font-semibold text-acs-emerald-950 font-english">
                                {formatBDT(item.amount)}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <span className="inline-flex items-center gap-1 rounded border border-emerald-700/30 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                                  <span>{item.status}</span>
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <ul className="divide-y divide-slate-100 md:hidden">
                      {recent.map((item) => (
                        <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                          <div className="min-w-0">
                            <strong className="block break-words text-slate-900">{item.title}</strong>
                            <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-slate-400" aria-hidden="true" />
                                <span>{formatMemberDate(item.date)}</span>
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <CreditCard className="h-3 w-3 text-slate-400" aria-hidden="true" />
                                <span>{item.detail}</span>
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <strong className="block text-acs-emerald-950 font-english">{formatBDT(item.amount)}</strong>
                            <span className="mt-1 inline-flex items-center gap-1 rounded border border-emerald-700/30 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                              <span>{item.status}</span>
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>

              {/* Bottom Row: Member Details & Qard Status */}
              <div className="grid gap-5 sm:grid-cols-2">
                <section className="rounded-xl border border-slate-200 border-l-4 border-l-acs-gold-600 bg-white p-6 shadow-sm">
                  <h2 className="text-lg text-acs-emerald-950 sm:text-xl">মেম্বারশিপ তথ্য</h2>
                  <dl className="mt-4 divide-y divide-slate-100 border-t border-slate-100 text-sm">
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="flex items-center gap-2 text-slate-600">
                        <Shield className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        <span>ফান্ডের ধরন</span>
                      </dt>
                      <dd className="font-semibold text-slate-900">
                        {member.fundType === "INVESTMENT" ? "ইনভেস্টমেন্ট ফান্ড (অংশীদারিত্ব)" : "সেভিংস ফান্ড (আমানত)"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="flex items-center gap-2 text-slate-600">
                        <Layers className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        <span>শেয়ার সংখ্যা</span>
                      </dt>
                      <dd className="font-semibold text-slate-900">{toBengaliNumerals(member.activeShares)}টি</dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="flex items-center gap-2 text-slate-600">
                        <CreditCard className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        <span>মাসিক কিস্তির পরিমাণ</span>
                      </dt>
                      <dd className="font-semibold text-slate-900 font-english">{formatBDT(member.monthlyCommitment)}</dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="flex items-center gap-2 text-slate-600">
                        <BookOpen className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        <span>পাসবই নম্বর</span>
                      </dt>
                      <dd className="font-semibold text-slate-900">{member.passbookNumber ?? "অপেক্ষমাণ"}</dd>
                    </div>
                  </dl>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg text-acs-emerald-950 sm:text-xl">সুদমুক্ত ঋণ</h2>
                    <span className="inline-flex items-center gap-1 rounded border border-acs-gold-600/40 bg-acs-gold-50 px-2.5 py-0.5 text-xs font-semibold text-acs-gold-900">
                      <Clock className="h-3 w-3 text-acs-gold-700" aria-hidden="true" />
                      প্রস্তুতি চলছে
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    জরুরি প্রয়োজনে সদস্যদের জন্য এই সুদমুক্ত ঋণ সুবিধাটি চালু করা হচ্ছে। ১২ মাস নিয়মিত সঞ্চয় করলে জমার ৫০% পর্যন্ত ঋণ সুবিধা পাওয়া যাবে।
                  </p>
                  {member.fundType === "SAVINGS" ? (
                    <div className="mt-4 border-t border-slate-100 pt-4 text-sm">
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>সদস্যতার বয়স</span>
                        <span>
                          {toBengaliNumerals(metrics.qardStatus.monthsActive)} /{" "}
                          {toBengaliNumerals(metrics.qardStatus.monthsRequired)} মাস
                        </span>
                      </div>
                      <div
                        className="mt-2 h-2.5 w-full rounded-full bg-slate-100"
                        role="progressbar"
                        aria-label="সদস্যতার সময়"
                        aria-valuenow={Math.min(metrics.qardStatus.monthsActive, 12)}
                        aria-valuemin={0}
                        aria-valuemax={12}
                      >
                        <div
                          className="h-full rounded-full bg-acs-emerald-800 transition-all"
                          style={{ width: `${Math.min(100, (metrics.qardStatus.monthsActive / 12) * 100)}%` }}
                        />
                      </div>
                      <p className="mt-3 text-xs text-slate-700">
                        বর্তমান সঞ্চয়ের ভিত্তিতে আপনি সর্বোচ্চ ঋণ পেতে পারেন:{" "}
                        <strong className="text-acs-emerald-950 font-english">
                          {formatBDT(metrics.qardStatus.maxBorrowingLimit)}
                        </strong>
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50/70 p-3.5 text-xs text-slate-700">
                      <div className="flex items-center gap-1.5 font-semibold text-acs-emerald-950">
                        <TrendingUp className="h-4 w-4 text-acs-gold-600" aria-hidden="true" />
                        <span>ইনভেস্টমেন্ট ফান্ড অংশীদারিত্ব</span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-slate-600">
                        ইনভেস্টমেন্ট ফান্ডের সদস্যদের তহবিল হালাল ব্যবসায় বিনিয়োগ থাকে এবং প্রতি কোয়ার্টারে অর্জিত লভ্যাংশ বণ্টন করা হয়।
                      </p>
                      <button
                        type="button"
                        onClick={() => changeView("returns")}
                        className="mt-2 inline-flex items-center gap-1 font-semibold text-acs-emerald-800 hover:underline"
                      >
                        <span>মুনাফার হিসাব দেখুন</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* VIEW: PASSBOOK */}
          {view === "passbook" && (
            <section
              aria-labelledby="passbook-heading"
              className="overflow-hidden rounded-xl border border-slate-200 bg-white print:overflow-visible print:rounded-none print:border-0"
            >
              <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-acs-emerald-900 px-4 py-5 text-white sm:px-6 print:break-inside-avoid print:border-b print:border-slate-300 print:bg-white print:px-0 print:pt-0 print:text-slate-900">
                <div className="flex min-w-0 items-center gap-3">
                  <Image
                    src="/brand/bengali_cooperative_savings_emblem.png"
                    alt=""
                    width={52}
                    height={52}
                    loading="eager"
                    className="h-10 w-10 shrink-0 object-contain sm:h-[52px] sm:w-[52px]"
                  />
                  <div>
                    <h2 id="passbook-heading" className="text-lg leading-snug sm:text-2xl">
                      আল-ইফাদা ডিজিটাল পাসবই
                    </h2>
                    <p className="mt-1 text-xs text-acs-emerald-100 print:text-slate-700">
                      সঞ্চয় আজ সমৃদ্ধ আগামীর জন্য
                    </p>
                  </div>
                </div>

                <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:w-auto">
                  <dl className="text-sm">
                    <dt className="text-xs text-acs-emerald-100 print:text-slate-700">পাসবই নম্বর</dt>
                    <dd className="font-semibold">{member.passbookNumber ?? "অপেক্ষমাণ"}</dd>
                  </dl>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    disabled={loading || detailErrors.includes("passbook")}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/35 px-3 text-sm font-semibold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60 print:hidden"
                  >
                    <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                    পাসবই প্রিন্ট করুন
                  </button>
                </div>
                <span aria-hidden="true" className="absolute bottom-0 left-4 h-0.5 w-8 bg-acs-gold-500 sm:left-6 print:hidden" />
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-4 sm:grid-cols-4 sm:px-6 print:break-inside-avoid print:grid-cols-4 print:px-0">
                {[
                  ["সদস্যের নাম", member.fullName],
                  ["সদস্য আইডি", member.memberId],
                  ["যোগদানের তারিখ", formatMemberDate(member.joinedDate)],
                  ["সক্রিয় শেয়ার", `${toBengaliNumerals(member.activeShares)}টি শেয়ার`],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-xs text-slate-600">{label}</dt>
                    <dd className="mt-0.5 break-words font-semibold text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>

              {detailErrors.includes("passbook") ? (
                <div className="p-5">
                  <ErrorPanel retry={() => void load()} />
                </div>
              ) : passbook.length === 0 ? (
                <div className="border-t border-slate-200 p-4 sm:px-6 print:px-0">
                  <p className="text-sm text-slate-600">
                    পাসবইয়ে এখনও কোনো লেনদেন নেই। কিস্তি যাচাই হলে এখানে দেখা যাবে।
                  </p>
                  <div className="mt-3 hidden justify-between font-semibold print:flex">
                    <span>বর্তমান ব্যালেন্স</span>
                    <span>{formatBDT(metrics.totalAccumulatedSavings)}</span>
                  </div>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block print:block print:overflow-visible">
                    <table className="w-full min-w-[640px] text-left text-sm print:min-w-0 print:table-fixed print:text-[11pt]">
                      <caption className="sr-only">পাসবইয়ের লেনদেন</caption>
                      <thead className="border-y border-slate-200 text-slate-600 print:table-header-group">
                        <tr>
                          <th scope="col" className="px-3 py-3 font-medium lg:pl-6 print:w-[17%] print:px-1">তারিখ</th>
                          <th scope="col" className="px-3 py-3 font-medium print:w-[29%] print:px-1">বিবরণ / ভাউচার নং</th>
                          <th scope="col" className="px-3 py-3 text-right font-medium print:w-[12%] print:px-1">জমা (+)</th>
                          <th scope="col" className="px-3 py-3 text-right font-medium print:w-[13%] print:px-1">উত্তোলন (−)</th>
                          <th scope="col" className="px-3 py-3 text-right font-medium print:w-[16%] print:px-1">মোট ব্যালেন্স</th>
                          <th scope="col" className="px-3 py-3 text-right font-medium lg:pr-6 print:w-[13%] print:px-1">অফিসিয়াল সিল</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {passbookEntries.map((entry) => (
                          <tr key={entry.id} className="print:break-inside-avoid">
                            <td className="px-3 py-3.5 text-slate-600 lg:pl-6 print:px-1 print:py-2">
                              <time dateTime={entry.entryDate}>{formatMemberDate(entry.entryDate)}</time>
                            </td>
                            <td className="break-words px-3 py-3.5 font-semibold text-slate-900 print:px-1 print:py-2">
                              {entry.particulars}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3.5 text-right font-medium tabular-nums text-acs-emerald-800 print:px-1 print:py-2">
                              {entry.depositAmount ? `+${formatBDT(entry.depositAmount)}` : <span className="text-slate-500">—</span>}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3.5 text-right font-medium tabular-nums text-red-700 print:px-1 print:py-2">
                              {entry.withdrawalAmount ? `−${formatBDT(entry.withdrawalAmount)}` : <span className="text-slate-500">—</span>}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums text-acs-emerald-950 print:px-1 print:py-2">
                              {formatBDT(entry.runningBalance)}
                            </td>
                            <td className="px-3 py-3.5 text-right lg:pr-6 print:px-1 print:py-2">
                              <PassbookVerified />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t border-slate-200 bg-acs-emerald-50 print:table-row-group print:bg-white">
                        <tr className="print:break-inside-avoid">
                          <th scope="row" colSpan={4} className="px-3 py-3.5 font-semibold text-slate-900 lg:pl-6 print:px-1">
                            বর্তমান ব্যালেন্স
                          </th>
                          <td className="whitespace-nowrap px-3 py-3.5 text-right text-lg font-semibold tabular-nums text-acs-emerald-800 print:px-1">
                            {formatBDT(metrics.totalAccumulatedSavings)}
                          </td>
                          <td className="px-3 py-3.5 text-right text-sm text-acs-emerald-800 lg:pr-6 print:px-1">
                            হিসাব চূড়ান্ত
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <ul className="divide-y divide-slate-100 border-t border-slate-200 px-4 md:hidden print:hidden">
                    {passbookEntries.map((entry) => (
                      <li key={entry.id} className="py-3.5">
                        <p className="break-words font-semibold text-slate-900">{entry.particulars}</p>
                        <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-600">
                          <time dateTime={entry.entryDate}>{formatMemberDate(entry.entryDate)}</time>
                          <PassbookVerified />
                        </div>
                        <dl className="mt-2 grid grid-cols-3 gap-2 text-xs tabular-nums">
                          <div>
                            <dt className="text-slate-600">জমা (+)</dt>
                            <dd className="break-words font-semibold text-acs-emerald-800">
                              {entry.depositAmount ? `+${formatBDT(entry.depositAmount)}` : <span className="text-slate-500">—</span>}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-600">উত্তোলন (−)</dt>
                            <dd className="break-words font-semibold text-red-700">
                              {entry.withdrawalAmount ? `−${formatBDT(entry.withdrawalAmount)}` : <span className="text-slate-500">—</span>}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-600">ব্যালেন্স</dt>
                            <dd className="break-words font-semibold text-acs-emerald-950">{formatBDT(entry.runningBalance)}</dd>
                          </div>
                        </dl>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}


          {/* VIEW: PAYMENTS */}
          {view === "payments" && (
            <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
              <div className="space-y-6">
                {member.status === "ACTIVE" ? (
                  <section className="rounded-xl border border-slate-200 border-l-4 border-l-acs-emerald-800 bg-white p-6 shadow-sm sm:p-7">
                    <h2 className="text-xl text-acs-emerald-950 sm:text-2xl">কিস্তির টাকা জমা দিন</h2>
                    <p className="mt-1 text-xs text-slate-600">
                      সমিতির নম্বরে টাকা পাঠানোর পর নিচের ফর্মে ট্রানজেকশন আইডি (TrxID) দিয়ে সাবমিট করুন। যাচাই শেষে আপনার অ্যাকাউন্টে ব্যালেন্স যোগ হবে।
                    </p>
                    <form onSubmit={submitPayment} className="mt-5 grid gap-4 sm:grid-cols-2">
                      <Input
                        id="payment-month"
                        label="কোন মাসের কিস্তি"
                        type="month"
                        value={installmentMonth}
                        onChange={(event) => setInstallmentMonth(event.target.value)}
                        required
                      />
                      <Input
                        id="payment-amount"
                        label="টাকার পরিমাণ (৳)"
                        type="number"
                        min="1"
                        max="10000000"
                        step="0.01"
                        inputMode="decimal"
                        value={paymentAmount}
                        onChange={(event) => setPaymentAmount(event.target.value)}
                        required
                      />
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="payment-method" className="text-xs font-semibold text-slate-700">
                          পেমেন্ট মেথড (মাধ্যম)
                        </label>
                        <select
                          id="payment-method"
                          value={paymentMethod}
                          onChange={(event) => setPaymentMethod(event.target.value)}
                          className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-acs-gold-500"
                        >
                          <option value="BKASH">বিকাশ (bKash)</option>
                          <option value="NAGAD">নগদ (Nagad)</option>
                          <option value="ROCKET">রকেট (Rocket)</option>
                          <option value="BANK_TRANSFER">ব্যাংক ট্রান্সফার</option>
                        </select>
                      </div>
                      <Input
                        id="payment-reference"
                        label="ট্রানজেকশন আইডি (TrxID)"
                        value={transactionId}
                        onChange={(event) => setTransactionId(event.target.value)}
                        maxLength={100}
                        required
                      />
                      <Input
                        id="payment-sender"
                        label="যে নম্বর থেকে পাঠিয়েছেন (ঐচ্ছিক)"
                        value={senderAccount}
                        onChange={(event) => setSenderAccount(event.target.value)}
                        maxLength={100}
                      />
                      <div className="flex items-end">
                        <Button type="submit" variant="primary" disabled={paymentBusy} className="min-h-11 w-full sm:w-auto">
                          {paymentBusy ? "সাবমিট হচ্ছে..." : "জমা নিশ্চিত করুন"}
                        </Button>
                      </div>
                    </form>
                    {paymentError && (
                      <p role="alert" className="mt-4 text-sm text-red-800">
                        {paymentError}
                      </p>
                    )}
                    {paymentSuccess && (
                      <p role="status" className="mt-4 text-sm font-semibold text-acs-emerald-900">
                        {paymentSuccess}
                      </p>
                    )}
                  </section>
                ) : (
                  <section className="rounded-xl border border-amber-300 bg-white p-6 shadow-sm">
                    <h2 className="text-xl text-acs-emerald-950">আগে NID ভেরিফিকেশন সম্পন্ন করুন</h2>
                    <p className="mt-2 text-sm text-slate-700">
                      জাতীয় পরিচয়পত্র ভেরিফাই করার পরই কেবল কিস্তির টাকা জমা দেওয়া যাবে।
                    </p>
                    <Button type="button" variant="outline" onClick={() => changeView("overview")} className="mt-4">
                      ভেরিফিকেশন পেজে যান
                    </Button>
                  </section>
                )}

                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg text-acs-emerald-950 sm:text-xl">কিস্তি জমার ইতিহাস</h2>
                  {detailErrors.includes("payments") ? (
                    <div className="mt-4">
                      <ErrorPanel retry={() => void load()} />
                    </div>
                  ) : payments.length === 0 ? (
                    <div className="mt-4">
                      <EmptyPanel message="এখনও কোনো কিস্তির তথ্য পাঠানো হয়নি।" />
                    </div>
                  ) : (
                    <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
                      {payments.map((payment) => (
                        <li key={payment.id} className="flex flex-wrap justify-between gap-4 py-4 text-sm">
                          <div>
                            <strong className="block text-slate-900">
                              {formatInstallmentMonth(payment.installmentMonth)} কিস্তি
                            </strong>
                            <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-slate-400" aria-hidden="true" />
                                <span>{formatMemberDate(payment.submittedAt)}</span>
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <CreditCard className="h-3 w-3 text-slate-400" aria-hidden="true" />
                                <span>{payment.paymentMethod}</span>
                              </span>
                            </div>
                            {payment.status === "REJECTED" && payment.rejectionReason && (
                              <p className="mt-1 text-xs text-red-800">বাতিলের কারণ: {payment.rejectionReason}</p>
                            )}
                          </div>
                          <div className="text-right">
                            <strong className="mb-1 block text-slate-900 font-english">{formatBDT(payment.amount)}</strong>
                            <StatusBadge status={payment.status} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <aside className="h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-acs-emerald-950">টাকা পাঠানোর নিয়মাবলী</h2>
                  <span className="inline-flex items-center gap-1 rounded border border-acs-emerald-700/30 bg-acs-emerald-50 px-2 py-0.5 text-xs font-semibold text-acs-emerald-800">
                    <Shield className="h-3 w-3 text-acs-emerald-700" aria-hidden="true" />
                    <span>জরুরি নিয়ম</span>
                  </span>
                </div>
                <ol className="mt-4 space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-acs-paper text-[11px] font-bold text-acs-emerald-900 border border-slate-200">
                      ১
                    </span>
                    <span className="pt-0.5">সমিতির নির্ধারিত বিকাশ, নগদ বা ব্যাংক অ্যাকাউন্টে কিস্তির টাকা পাঠান।</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-acs-paper text-[11px] font-bold text-acs-emerald-900 border border-slate-200">
                      ২
                    </span>
                    <span className="pt-0.5">টাকা পাঠানো শেষে ফিরতি মেসেজের TrxID কপি করে এই ফর্মে লিখে পাঠান।</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-acs-paper text-[11px] font-bold text-acs-emerald-900 border border-slate-200">
                      ৩
                    </span>
                    <span className="pt-0.5">কোনো ভুল তথ্য দিলে জমা অনুমোদন করা হবে না।</span>
                  </li>
                </ol>
                <div className="mt-5 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-acs-emerald-700" aria-hidden="true" />
                    <span>কিস্তি দেওয়ার সময়: প্রতি মাসের ১ থেকে ১০ তারিখ</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-acs-emerald-700" aria-hidden="true" />
                    <span>প্রতি শেয়ার: মাসে ১,০০০ টাকা</span>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {/* VIEW: RETURNS */}
          {view === "returns" && member.fundType === "INVESTMENT" && (
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-acs-paper px-6 py-4">
                <div>
                  <h2 className="text-xl text-acs-emerald-950">অর্জিত মুনাফার বিবরণী</h2>
                  <p className="mt-0.5 text-xs text-slate-600">বাণিজ্যিক অংশীদারিত্বের ভিত্তিতে ত্রৈমাসিক লভ্যাংশ বণ্টন</p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="flex items-center gap-1 text-xs text-slate-500 sm:justify-end">
                    <TrendingUp className="h-3.5 w-3.5 text-acs-gold-600" aria-hidden="true" />
                    <span>মোট অর্জিত মুনাফা</span>
                  </span>
                  <strong className="block font-english text-xl font-bold text-acs-gold-800">{formatBDT(metrics.totalProfitEarned)}</strong>
                </div>
              </div>

              {detailErrors.includes("returns") ? (
                <div className="p-5">
                  <ErrorPanel retry={() => void load()} />
                </div>
              ) : profits.length === 0 ? (
                <div className="p-6">
                  <EmptyPanel message="এখনও কোনো মুনাফা দেওয়া হয়নি। মুনাফা যোগ হলে এখানে দেখা যাবে।" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-acs-paper text-xs font-semibold uppercase tracking-wider text-slate-600">
                      <tr>
                        <th className="px-6 py-3">তারিখ</th>
                        <th className="px-6 py-3">মুনাফা বণ্টন চক্র</th>
                        <th className="px-6 py-3">আপনার শেয়ার</th>
                        <th className="px-6 py-3 text-right">মুনাফার পরিমাণ</th>
                        <th className="px-6 py-3 text-center">স্ট্যাটাস</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {profits.map((profit) => (
                        <tr key={profit.id} className="hover:bg-acs-paper/40">
                          <td className="px-6 py-3.5 whitespace-nowrap text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                              <span>{formatMemberDate(profit.creditedAt)}</span>
                            </span>
                          </td>
                          <td className="px-6 py-3.5 font-semibold text-slate-900">
                            {profit.distribution.cycleName}
                          </td>
                          <td className="px-6 py-3.5 text-slate-700">
                            {toBengaliNumerals(profit.shareCount)}টি শেয়ার
                          </td>
                          <td className="px-6 py-3.5 text-right font-bold text-acs-emerald-950 font-english">
                            {formatBDT(profit.profitAmount)}
                          </td>
                          <td className="px-6 py-3.5 text-center">
                            <span className="inline-flex items-center gap-1 rounded border border-emerald-700/30 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                              <span>যোগ হয়েছে</span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {view === "returns" && member.fundType === "SAVINGS" && (
            <EmptyPanel message="সেভিংস ফান্ড সম্পূর্ণ সুদমুক্ত ও লাভহীন (আমানত হিসেবে সংরক্ষিত)। আপনার জমানো মূলধন ১০০% নিরাপদ।" />
          )}

          {/* VIEW: QARD */}
          {view === "qard" && (
            <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl text-acs-emerald-950 sm:text-2xl">
                  সুদমুক্ত ঋণ
                </h2>
                <span className="inline-flex items-center gap-1 rounded border border-acs-gold-600/40 bg-acs-gold-50 px-2.5 py-0.5 text-xs font-semibold text-acs-gold-900">
                  <Clock className="h-3 w-3 text-acs-gold-700" aria-hidden="true" />
                  <span>প্রস্তুতি চলছে</span>
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-700">
                কর্জে হাসানাহ হলো জরুরি প্রয়োজনে দেওয়া সুদমুক্ত ঋণ। পরিচালনা পর্ষদ অনুমোদন দিলে এখান থেকে আবেদন করা যাবে।
              </p>
              {member.fundType === "SAVINGS" ? (
                <div className="mt-6 border-t border-slate-200 pt-5 text-sm">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>সদস্যতার বয়স</span>
                    <span>
                      {toBengaliNumerals(metrics.qardStatus.monthsActive)} /{" "}
                      {toBengaliNumerals(metrics.qardStatus.monthsRequired)} মাস
                    </span>
                  </div>
                  <div
                    className="mt-2 h-3 rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label="সদস্যতার সময়"
                    aria-valuenow={Math.min(metrics.qardStatus.monthsActive, 12)}
                    aria-valuemin={0}
                    aria-valuemax={12}
                  >
                    <div
                      className="h-full rounded-full bg-acs-emerald-800 transition-all"
                      style={{ width: `${Math.min(100, (metrics.qardStatus.monthsActive / 12) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-4 text-xs text-slate-700">
                    বর্তমান সঞ্চয়ের ভিত্তিতে আপনি সর্বোচ্চ ঋণ পেতে পারেন:{" "}
                    <strong className="text-base text-acs-emerald-950 font-english">
                      {formatBDT(metrics.qardStatus.maxBorrowingLimit)}
                    </strong>
                  </p>
                </div>
              ) : (
                <div className="mt-6 rounded-lg border border-slate-100 bg-slate-50/70 p-4 text-xs text-slate-700">
                  <div className="flex items-center gap-1.5 font-semibold text-acs-emerald-950">
                    <TrendingUp className="h-4 w-4 text-acs-gold-600" aria-hidden="true" />
                    <span>ইনভেস্টমেন্ট ফান্ড অংশীদারিত্ব</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-slate-600">
                    ইনভেস্টমেন্ট ফান্ডের সদস্যদের তহবিল সরাসরি ব্যবসায়িক প্রকল্পে বিনিয়োগ থাকে এবং প্রতি কোয়ার্টারে অর্জিত লভ্যাংশ বণ্টন করা হয়। সুদমুক্ত ঋণ সুবিধা মূলত সেভিংস ফান্ড সদস্যদের জরুরি প্রয়োজনে দেওয়া হয়ে থাকে।
                  </p>
                  <button
                    type="button"
                    onClick={() => changeView("returns")}
                    className="mt-3 inline-flex items-center gap-1 font-semibold text-acs-emerald-800 hover:underline"
                  >
                    <span>মুনাফার হিসাব দেখুন</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}
        </main>
      )}
    </div>
  );
}
