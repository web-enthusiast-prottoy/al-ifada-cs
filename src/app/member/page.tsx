"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, LogOut } from "lucide-react";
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

const views: { id: View; label: string }[] = [
  { id: "overview", label: "সারসংক্ষেপ" },
  { id: "passbook", label: "ডিজিটাল পাস-বই" },
  { id: "payments", label: "পেমেন্ট ইতিহাস" },
  { id: "returns", label: "মুনাফা" },
  { id: "qard", label: "কর্জে হাসানাহ" },
];

function paymentLabel(status: PaymentStatus) {
  return status === "VERIFIED" ? "অনুমোদিত" : status === "PENDING" ? "যাচাই চলছে" : "বাতিল";
}

function formatMemberDate(value: string) {
  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka",
  }).format(new Date(value));
}

function formatInstallmentMonth(value: string) {
  const [year, month] = value.split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) return value;
  return new Intl.DateTimeFormat("bn-BD", {
    month: "long", year: "numeric", timeZone: "Asia/Dhaka",
  }).format(new Date(Date.UTC(year, month - 1, 1, 12)));
}

function StatusBadge({ status }: { status: Metrics["currentMonthStatus"] | PaymentStatus }) {
  const label = status === "PAID" || status === "VERIFIED" ? "অনুমোদিত"
    : status === "PENDING" ? "যাচাই চলছে"
    : status === "REJECTED" ? "বাতিল" : "জমা বাকি";
  const style = status === "PAID" || status === "VERIFIED"
    ? "bg-acs-emerald-50 text-acs-emerald-900"
    : status === "PENDING"
      ? "bg-amber-100 text-amber-900"
      : "bg-red-50 text-red-800";
  return <span className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-sm font-semibold ${style}`}>
    <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />{label}
  </span>;
}

function ErrorPanel({ retry, message = "তথ্য লোড করা যায়নি।" }: { retry: () => void; message?: string }) {
  return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-900">
    <p>{message}</p>
    <Button type="button" variant="outline" size="sm" onClick={retry} className="mt-3">আবার চেষ্টা করুন</Button>
  </div>;
}

function EmptyPanel({ message }: { message: string }) {
  return <p className="rounded-xl border border-slate-200 bg-white p-6 text-slate-600">{message}</p>;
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
  const [installmentMonth, setInstallmentMonth] = useState(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit" }).format(new Date()));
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
      if (!response.ok) throw new Error("সদস্য হিসাব লোড করা যায়নি।");
      const data: DashboardData = await response.json();
      setDashboard(data);
      if (data.access || !data.metrics) return;

      const paths = ["payments", "passbook", "returns"] as const;
      const results = await Promise.allSettled(paths.map(async (path) => {
        const res = await fetch(`/api/v1/member/${path}`, { cache: "no-store" });
        if (!res.ok) throw new Error(path);
        return res.json();
      }));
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
      setError(cause instanceof Error ? cause.message : "সদস্য হিসাব লোড করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const syncView = () => {
      const candidate = new URLSearchParams(window.location.search).get("view");
      setView(views.some((item) => item.id === candidate) ? candidate as View : "overview");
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
      if (!response.ok) throw new Error(result.error || "NID যাচাই করা যায়নি। আবার চেষ্টা করুন।");
      setNidNumber("");
      setDateOfBirth("");
      await load();
    } catch (cause) {
      setNidError(cause instanceof Error ? cause.message : "NID যাচাই করা যায়নি। আবার চেষ্টা করুন।");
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
        body: JSON.stringify({ installmentMonth, amount: Number(paymentAmount), paymentMethod, transactionId, senderAccount }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "জমার তথ্য সংরক্ষণ করা যায়নি।");
      setTransactionId("");
      setSenderAccount("");
      setPaymentAmount("");
      setPaymentSuccess("জমার তথ্য পাঠানো হয়েছে। যাচাই শেষে পাস-বইয়ে যুক্ত হবে।");
      await load();
    } catch (cause) {
      setPaymentError(cause instanceof Error ? cause.message : "জমার তথ্য সংরক্ষণ করা যায়নি।");
    } finally {
      setPaymentBusy(false);
    }
  };

  if (loading && !dashboard) {
    return <main className="mx-auto w-full max-w-7xl px-5 py-10" aria-busy="true">
      <div className="h-9 w-64 rounded bg-slate-200 motion-safe:animate-pulse" />
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <div className="h-56 rounded-xl bg-acs-emerald-900/20 motion-safe:animate-pulse" />
        <div className="h-56 rounded-xl bg-slate-200 motion-safe:animate-pulse" />
      </div>
      <p className="mt-5 text-slate-700">সদস্য হিসাব লোড হচ্ছে...</p>
    </main>;
  }
  if (error || !dashboard) {
    return <main className="mx-auto max-w-xl px-5 py-20"><ErrorPanel retry={() => void load()} message={error ?? undefined} /></main>;
  }

  const { member, metrics } = dashboard;
  const currentMonth = new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka", month: "long", year: "numeric",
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
      status: "ক্রেডিট হয়েছে",
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 3);

  return <div className="min-h-screen bg-acs-paper">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3 rounded focus-visible:outline-2">
          <Image src="/brand/bengali_cooperative_savings_emblem.png" alt="" width={48} height={48} priority className="h-11 w-11 shrink-0 object-contain" />
          <span className="font-heading text-base leading-tight text-acs-emerald-950 sm:text-lg">আল-ইফাদা<br />কো-অপারেটিভ সেভিংস</span>
        </Link>
        <div className="flex min-w-0 items-center gap-2 sm:gap-5">
          <span className="hidden max-w-56 truncate text-slate-700 sm:block">{member.fullName}</span>
          <button type="button" onClick={logout} className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-3 text-slate-700 transition-colors motion-reduce:transition-none hover:bg-red-50 hover:text-red-800" aria-label="লগআউট">
            <LogOut className="h-5 w-5" aria-hidden="true" /><span className="hidden md:inline">লগআউট</span>
          </button>
        </div>
      </div>
      {!dashboard.access && <nav aria-label="সদস্য পোর্টাল" className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-5 sm:px-8">
        {views.filter((item) => item.id !== "returns" || member.fundType === "INVESTMENT").map((item) =>
          <button key={item.id} type="button" onClick={() => changeView(item.id)}
            aria-current={view === item.id ? "page" : undefined}
            className={`min-h-11 shrink-0 border-b-[3px] px-3 py-2 text-sm font-semibold transition-colors motion-reduce:transition-none sm:px-4 ${view === item.id
              ? "border-acs-emerald-800 text-acs-emerald-950"
              : "border-transparent text-slate-600 hover:border-slate-300 hover:text-acs-emerald-800"}`}>
            {item.label}
          </button>
        )}
      </nav>}
    </header>
    {logoutError && <div role="alert" className="mx-auto max-w-7xl px-5 pt-3 text-red-800">{logoutError}</div>}

    {dashboard.access || !metrics ? <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
      <div className="rounded-xl border border-slate-200 bg-white p-7 sm:p-10">
        <h1 className="text-3xl text-acs-emerald-950">সদস্য হিসাব বর্তমানে সক্রিয় নয়</h1>
        <p className="mt-3 text-slate-700">হিসাবের অবস্থা জানতে ACS কার্যালয়ে যোগাযোগ করুন।</p>
        <div className="mt-7 border-t border-slate-200 pt-5 text-slate-700">
          <p>সদস্য নম্বর <strong className="ml-2 text-acs-emerald-950">{member.memberId}</strong></p>
          {member.passbookNumber && <p className="mt-2">পাস-বই নম্বর <strong className="ml-2 text-acs-emerald-950">{member.passbookNumber}</strong></p>}
        </div>
      </div>
    </main> : <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl text-acs-emerald-950 sm:text-4xl">{view === "overview" ? "আপনার হিসাব এক নজরে" : views.find((item) => item.id === view)?.label}</h1>
          <p className="mt-1 text-slate-600">{view === "overview" ? "সঞ্চয়, কিস্তি ও অনুমোদিত লেনদেন" : member.fullName}</p></div>
        <div className="text-left text-sm text-slate-600 sm:text-right">সদস্য নম্বর<strong className="block text-base text-acs-emerald-950">{member.memberId}</strong></div>
      </div>

      {member.status === "PENDING" && <section className="mb-7 rounded-xl border border-amber-300 bg-white p-6 sm:p-7" aria-labelledby="nid-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 id="nid-heading" className="text-2xl text-acs-emerald-950">আপনার ID যাচাই বাকি</h2>
            <p className="mt-2 text-slate-700">NID নম্বর ও জন্মতারিখ দিয়ে যাচাই করুন। যাচাই শেষে জমার তথ্য পাঠাতে পারবেন।</p></div>
          <span className="rounded-md bg-amber-100 px-3 py-1 font-semibold text-amber-900">যাচাই হয়নি</span>
        </div>
        <form onSubmit={submitNid} className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Input id="nid-number" label="NID নম্বর" inputMode="numeric" autoComplete="off" value={nidNumber} onChange={(event) => setNidNumber(event.target.value)} required />
          <Input id="nid-birth-date" label="জন্মতারিখ" type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} required />
          <Button type="submit" variant="primary" disabled={nidBusy} className="min-h-11">{nidBusy ? "যাচাই হচ্ছে..." : "NID যাচাই করুন"}</Button>
        </form>
        {nidError && <p role="alert" className="mt-4 text-red-800">{nidError}</p>}
      </section>}

      {view === "overview" && <>
        <div className="grid gap-5 lg:grid-cols-[1.16fr_.84fr]">
          <section className="flex min-h-60 flex-col justify-between rounded-xl bg-acs-emerald-950 p-7 text-white sm:p-8">
            <div><p className="text-emerald-100">পাস-বইয়ে যাচাইকৃত স্থিতি</p><p className="mt-2 break-words font-english text-5xl font-bold tracking-tight sm:text-6xl">{formatBDT(metrics.totalAccumulatedSavings)}</p></div>
            <div className="mt-7 flex flex-wrap items-end justify-between gap-4 border-t border-white/25 pt-4">
              <div>{member.fundType === "INVESTMENT" ? <><p className="text-emerald-100">অর্জিত মুনাফা</p><strong className="text-2xl text-acs-gold-400">{formatBDT(metrics.totalProfitEarned)}</strong></> : <p className="text-emerald-100">সেভিংস ফান্ড · মূলধন সংরক্ষণ</p>}</div>
              <span className="text-emerald-100">{toBengaliNumerals(member.activeShares)}টি সক্রিয় শেয়ার</span>
            </div>
          </section>
          <section className="flex min-h-60 flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="text-2xl text-acs-emerald-950">{currentMonth} কিস্তি</h2><StatusBadge status={metrics.currentMonthStatus} /></div>
            <div><p className="font-english text-4xl font-bold text-acs-emerald-950">{formatBDT(member.monthlyCommitment)}</p>
              <p className="mt-2 text-slate-600">{metrics.currentMonthStatus === "PAID" ? "আপনার কিস্তি অনুমোদিত হয়েছে।"
                : metrics.currentMonthStatus === "PENDING" ? "জমা দেওয়া হয়েছে। অনুমোদনের পর পাস-বইয়ে যুক্ত হবে।"
                : metrics.currentMonthStatus === "REJECTED" ? "সর্বশেষ জমা বাতিল হয়েছে। পেমেন্ট ইতিহাসে কারণ দেখুন।"
                : "এই মাসের কিস্তি এখনো জমা হয়নি।"}</p></div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <span className="text-sm text-slate-600">প্রতি মাসের ১–১০ তারিখ</span>
              <Button type="button" variant="outline" size="sm" onClick={() => changeView("payments")}>পেমেন্ট ইতিহাস</Button>
            </div>
          </section>
        </div>
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.47fr_.53fr]">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl text-acs-emerald-950">সাম্প্রতিক কার্যক্রম</h2><button type="button" onClick={() => changeView("passbook")} className="min-h-11 rounded px-2 font-semibold text-acs-emerald-800 hover:bg-acs-emerald-50">পূর্ণ পাস-বই</button></div>
            {detailErrors.length > 0 && <div className="mt-4"><ErrorPanel retry={() => void load()} message="কিছু লেনদেন লোড করা যায়নি।" /></div>}
            {recent.length === 0 ? <p className="mt-5 border-t border-slate-200 pt-5 text-slate-600">এখনো কোনো লেনদেন নেই। যাচাইকৃত জমা এখানে দেখা যাবে।</p>
              : <ul className="mt-3 divide-y divide-slate-200 border-t border-slate-200">{recent.map((item) =>
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0"><strong className="block break-words text-slate-900">{item.title}</strong><span className="text-sm text-slate-600">{formatMemberDate(item.date)} · {item.detail}</span></div>
                  <div className="text-right"><strong className="block text-acs-emerald-950">{formatBDT(item.amount)}</strong><span className="text-sm text-slate-600">{item.status}</span></div>
                </li>
              )}</ul>}
          </section>
          <aside className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-2xl text-acs-emerald-950">সদস্যতার বিবরণ</h2>
            <dl className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
              <div className="flex justify-between gap-3 py-3"><dt className="text-slate-600">তহবিল</dt><dd className="m-0 text-right font-semibold">{member.fundType === "INVESTMENT" ? "ইনভেস্টমেন্ট" : "সেভিংস"}</dd></div>
              <div className="flex justify-between gap-3 py-3"><dt className="text-slate-600">সক্রিয় শেয়ার</dt><dd className="m-0 font-semibold">{toBengaliNumerals(member.activeShares)}টি</dd></div>
              <div className="flex justify-between gap-3 py-3"><dt className="text-slate-600">মাসিক কিস্তি</dt><dd className="m-0 font-semibold">{formatBDT(member.monthlyCommitment)}</dd></div>
              <div className="flex justify-between gap-3 py-3"><dt className="text-slate-600">পাস-বই নম্বর</dt><dd className="m-0 font-semibold">{member.passbookNumber ?? "অপেক্ষমাণ"}</dd></div>
            </dl>
            <div className="mt-5 h-1 w-14 bg-acs-gold-600" aria-hidden="true" />
            <p className="mt-3 text-sm text-slate-600">পেমেন্টের নতুন নির্দেশনা পরে অ্যাডমিন প্যানেল থেকে যোগ করা হবে।</p>
          </aside>
        </div>
      </>}

      {view === "passbook" && <section className="overflow-hidden rounded-xl border border-acs-emerald-900/30 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-acs-gold-600 bg-acs-emerald-950 p-6 text-white">
          <div className="flex items-center gap-3"><BookOpen className="h-7 w-7 text-acs-gold-400" aria-hidden="true" /><div><h2 className="text-xl">আল-ইফাদা ডিজিটাল পাস-বই</h2><p className="text-sm text-acs-gold-400">সঞ্চয় আজ সমৃদ্ধ আগামীর জন্য</p></div></div>
          <strong>পাস-বই নম্বর {member.passbookNumber ?? "অপেক্ষমাণ"}</strong>
        </div>
        {detailErrors.includes("passbook") ? <div className="p-5"><ErrorPanel retry={() => void load()} /></div>
          : passbook.length === 0 ? <div className="p-5"><EmptyPanel message="এখনো কোনো যাচাইকৃত জমা নেই। অনুমোদনের পর এখানে দেখা যাবে।" /></div>
            : <>
              <div className="hidden md:block"><table className="w-full text-left"><thead className="bg-acs-paper text-sm text-slate-700"><tr><th className="p-4">তারিখ</th><th className="p-4">বিবরণ</th><th className="p-4 text-right">জমা</th><th className="p-4 text-right">উত্তোলন</th><th className="p-4 text-right">স্থিতি</th><th className="p-4 text-right">অবস্থা</th></tr></thead><tbody className="divide-y divide-slate-200">{[...passbook].reverse().map((entry) => <tr key={entry.id}><td className="p-4">{formatMemberDate(entry.entryDate)}</td><td className="p-4">{entry.particulars}</td><td className="p-4 text-right">{entry.depositAmount ? formatBDT(entry.depositAmount) : "০"}</td><td className="p-4 text-right">{entry.withdrawalAmount ? formatBDT(entry.withdrawalAmount) : "০"}</td><td className="p-4 text-right font-semibold">{formatBDT(entry.runningBalance)}</td><td className="p-4 text-right text-acs-emerald-800">যাচাইকৃত</td></tr>)}</tbody></table></div>
              <ul className="divide-y divide-slate-200 md:hidden">{[...passbook].reverse().map((entry) => <li key={entry.id} className="p-5">
                <div className="flex justify-between gap-3"><strong>{entry.particulars}</strong><span className="shrink-0 text-acs-emerald-800">যাচাইকৃত</span></div>
                <p className="mt-1 text-sm text-slate-600">{formatMemberDate(entry.entryDate)}</p>
                <div className="mt-3 flex flex-wrap justify-between gap-3"><span>জমা {formatBDT(entry.depositAmount)}</span>{entry.withdrawalAmount > 0 && <span>উত্তোলন {formatBDT(entry.withdrawalAmount)}</span>}<strong>স্থিতি {formatBDT(entry.runningBalance)}</strong></div>
              </li>)}</ul>
            </>}
      </section>}

      {view === "payments" && <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-5">
          {member.status === "ACTIVE" ? <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-2xl text-acs-emerald-950">জমার তথ্য দিন</h2>
            <p className="mt-2 text-slate-700">পেমেন্ট করার পর ট্রানজেকশন নম্বর দিন। জমা অনুমোদিত হলে পাস-বইয়ে যোগ হবে।</p>
            <form onSubmit={submitPayment} className="mt-5 grid gap-4 sm:grid-cols-2">
              <Input id="payment-month" label="কিস্তির মাস" type="month" value={installmentMonth} onChange={(event) => setInstallmentMonth(event.target.value)} required />
              <Input id="payment-amount" label="জমার পরিমাণ (টাকা)" type="number" min="1" max="10000000" step="0.01" inputMode="decimal" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} required />
              <div className="flex flex-col gap-1.5"><label htmlFor="payment-method" className="text-sm font-semibold text-slate-800">পেমেন্ট মাধ্যম</label><select id="payment-method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-acs-gold-500"><option value="BKASH">বিকাশ</option><option value="NAGAD">নগদ</option><option value="ROCKET">রকেট</option><option value="BANK_TRANSFER">ব্যাংক ট্রান্সফার</option></select></div>
              <Input id="payment-reference" label="ট্রানজেকশন নম্বর" value={transactionId} onChange={(event) => setTransactionId(event.target.value)} maxLength={100} required />
              <Input id="payment-sender" label="প্রেরকের অ্যাকাউন্ট (ঐচ্ছিক)" value={senderAccount} onChange={(event) => setSenderAccount(event.target.value)} maxLength={100} />
              <div className="flex items-end"><Button type="submit" variant="primary" disabled={paymentBusy} className="min-h-11 w-full sm:w-auto">{paymentBusy ? "পাঠানো হচ্ছে..." : "জমার তথ্য পাঠান"}</Button></div>
            </form>
            {paymentError && <p role="alert" className="mt-4 text-red-800">{paymentError}</p>}
            {paymentSuccess && <p role="status" className="mt-4 text-acs-emerald-900">{paymentSuccess}</p>}
          </section> : <section className="rounded-xl border border-amber-300 bg-white p-6"><h2 className="text-2xl text-acs-emerald-950">জমার তথ্য দিতে ID যাচাই করুন</h2><Button type="button" variant="outline" onClick={() => changeView("overview")} className="mt-4">NID যাচাইয়ে যান</Button></section>}
        <section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-2xl text-acs-emerald-950">জমার ইতিহাস</h2>
          {detailErrors.includes("payments") ? <div className="mt-5"><ErrorPanel retry={() => void load()} /></div>
            : payments.length === 0 ? <div className="mt-5"><EmptyPanel message="এখনো কোনো পেমেন্ট জমার তথ্য নেই।" /></div>
              : <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200">{payments.map((payment) => <li key={payment.id} className="flex flex-wrap justify-between gap-4 py-4"><div><strong className="block">{formatInstallmentMonth(payment.installmentMonth)} কিস্তি</strong><span className="text-sm text-slate-600">{formatMemberDate(payment.submittedAt)} · {payment.paymentMethod}</span>{payment.status === "REJECTED" && payment.rejectionReason && <p className="mt-2 text-sm text-red-800">কারণ: {payment.rejectionReason}</p>}</div><div className="text-right"><strong className="mb-1 block">{formatBDT(payment.amount)}</strong><StatusBadge status={payment.status} /></div></li>)}</ul>}
        </section></div>
        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-xl text-acs-emerald-950">পেমেন্ট নির্দেশনা</h2><p className="mt-3 text-slate-700">ACS-এর দেওয়া পেমেন্ট মাধ্যমেই টাকা পাঠান। এখানে শুধু জমার তথ্য নথিভুক্ত হয়; অনুমোদনের আগে স্থিতিতে যোগ হয় না।</p></aside>
      </div>}

      {view === "returns" && member.fundType === "INVESTMENT" && <section className="rounded-xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap justify-between gap-4"><h2 className="text-2xl text-acs-emerald-950">অর্জিত মুনাফা</h2><strong className="text-3xl text-acs-gold-800">{formatBDT(metrics.totalProfitEarned)}</strong></div>
        {detailErrors.includes("returns") ? <div className="mt-5"><ErrorPanel retry={() => void load()} /></div>
          : profits.length === 0 ? <div className="mt-5"><EmptyPanel message="এখনো কোনো মুনাফা ক্রেডিট হয়নি।" /></div>
            : <ul className="mt-5 divide-y divide-slate-200 border-t border-slate-200">{profits.map((profit) => <li key={profit.id} className="flex flex-wrap justify-between gap-3 py-4"><div><strong className="block">{profit.distribution.cycleName}</strong><span className="text-sm text-slate-600">{formatMemberDate(profit.creditedAt)} · {toBengaliNumerals(profit.shareCount)}টি শেয়ার</span></div><strong className="text-acs-gold-800">{formatBDT(profit.profitAmount)}</strong></li>)}</ul>}
      </section>}
      {view === "returns" && member.fundType === "SAVINGS" && <EmptyPanel message="সেভিংস ফান্ডে মুনাফা প্রযোজ্য নয়। আপনার জমা ও স্থিতি ডিজিটাল পাস-বইয়ে দেখুন।" />}

      {view === "qard" && <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-2xl text-acs-emerald-950">কর্জে হাসানাহ</h2>
        <p className="mt-3 text-slate-700">সুদমুক্ত ঋণ সেবাটি প্রস্তুতিমূলক পর্যায়ে রয়েছে। আবেদন এখনো খোলা হয়নি।</p>
        {member.fundType === "SAVINGS" && <div className="mt-6 border-t border-slate-200 pt-5">
          <p>সদস্যতার সময়: {toBengaliNumerals(metrics.qardStatus.monthsActive)} / {toBengaliNumerals(metrics.qardStatus.monthsRequired)} মাস</p>
          <div className="mt-3 h-3 rounded-full bg-slate-200" role="progressbar" aria-label="সদস্যতার সময়" aria-valuenow={Math.min(metrics.qardStatus.monthsActive, 12)} aria-valuemin={0} aria-valuemax={12}><div className="h-full rounded-full bg-acs-emerald-800" style={{ width: `${Math.min(100, metrics.qardStatus.monthsActive / 12 * 100)}%` }} /></div>
          <p className="mt-4">বর্তমান সঞ্চয়ের ভিত্তিতে সম্ভাব্য সর্বোচ্চ সীমা: <strong>{formatBDT(metrics.qardStatus.maxBorrowingLimit)}</strong></p>
        </div>}
        {member.fundType === "INVESTMENT" && <p className="mt-4 text-slate-600">সঞ্চয় তহবিলের যোগ্যতার নিয়ম এখানে প্রযোজ্য নয়।</p>}
      </section>}
    </main>}
  </div>;
}
