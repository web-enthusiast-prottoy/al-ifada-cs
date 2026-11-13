"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Wallet,
  Clock,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  FileText,
  LogOut,
  PlusCircle,
  ShieldCheck,
  Building,
  Coins,
  Send,
  HelpCircle,
  Percent,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { Input } from "@/components/ui/Input";
import { formatBDT, formatDate, toBengaliNumerals } from "@/lib/utils";

interface DashboardData {
  member: {
    id: string;
    memberId: string;
    fullName: string;
    phone: string;
    email: string | null;
    role: string;
    fundType: string;
    activeShares: number;
    monthlyCommitment: number;
    passbookNumber: string | null;
    joinedDate: string;
  };
  metrics: {
    totalAccumulatedSavings: number;
    activeShares: number;
    monthlyCommitment: number;
    currentMonthStatus: "PAID" | "PENDING" | "DUE";
    totalProfitEarned: number;
    returnOnSpentPercent: string;
    qardStatus: {
      isEligible: boolean;
      monthsActive: number;
      monthsRequired: number;
      maxBorrowingLimit: number;
    };
  };
}

interface PassbookEntry {
  id: string;
  entryDate: string;
  particulars: string;
  depositAmount: number;
  withdrawalAmount: number;
  runningBalance: number;
  signatureHash: string;
}

interface PaymentHistoryItem {
  id: string;
  installmentMonth: string;
  amount: number;
  paymentMethod: string;
  transactionId: string | null;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  submittedAt: string;
  rejectionReason: string | null;
}

export default function MemberDashboard() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [passbook, setPassbook] = useState<PassbookEntry[]>([]);
  const [payments, setPayments] = useState<PaymentHistoryItem[]>([]);
  const [activeTab, setActiveTab] = useState<"passbook" | "payment" | "returns" | "qard">("passbook");

  // Payment Form State
  const [amount, setAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("BKASH");
  const [transactionId, setTransactionId] = useState<string>("");
  const [senderAccount, setSenderAccount] = useState<string>("");
  const [installmentMonth, setInstallmentMonth] = useState<string>(
    new Date().toISOString().slice(0, 7)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fetch Member Dashboard Info
  const loadData = async () => {
    try {
      const res = await fetch("/api/v1/member/dashboard");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const json = await res.json();
      if (json.success) {
        setData(json);
        setAmount(String(json.metrics.monthlyCommitment));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadPassbook = async () => {
    try {
      const res = await fetch("/api/v1/member/passbook");
      const json = await res.json();
      if (json.success) {
        setPassbook(json.entries || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadPayments = async () => {
    try {
      const res = await fetch("/api/v1/member/payments");
      const json = await res.json();
      if (json.success) {
        setPayments(json.payments || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
    loadPassbook();
    loadPayments();
  }, []);

  const handleLogout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    localStorage.removeItem("acs_token");
    router.push("/");
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitSuccess(null);
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/v1/member/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          paymentMethod,
          transactionId,
          senderAccount,
          installmentMonth,
          paymentType: "MONTHLY_INSTALLMENT",
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "পেমেন্ট জমাদানে ত্রুটি হয়েছে।");

      setSubmitSuccess(json.message);
      setTransactionId("");
      setSenderAccount("");
      loadData();
      loadPayments();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError("পেমেন্ট ব্যর্থ হয়েছে।");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-acs-paper flex items-center justify-center">
        <div className="text-center flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-acs-emerald-800 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-semibold text-slate-600">আল-ইফাদা সদস্য পোর্টাল লোড হচ্ছে...</span>
        </div>
      </div>
    );
  }

  const { member, metrics } = data;

  return (
    <div className="min-h-screen bg-acs-paper flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-acs-gold-500 shadow-sm">
              <Image src="/brand/acs_logo.jpg" alt="ACS Logo" fill sizes="40px" className="object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-acs-emerald-950 text-base">{member.fullName}</span>
                <span className="text-xs bg-acs-emerald-50 text-acs-emerald-800 px-2 py-0.5 rounded border border-acs-emerald-300  font-bold">
                  {member.memberId}
                </span>
              </div>
              <span className="text-xs text-slate-500">
                পাস-বই নং: <strong className="text-slate-700">{member.passbookNumber || "অপেক্ষমাণ"}</strong> •{" "}
                {member.fundType === "INVESTMENT" ? "ইনভেস্টমেন্ট ফান্ড" : "সেভিংস ফান্ড"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex text-xs">
                মূল ওয়েবসাইট
              </Button>
            </Link>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">লগআউট</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full space-y-8">
        {/* MONTHLY INSTALLMENT BANNER */}
        <div className="bg-gradient-to-r from-acs-emerald-900 to-acs-emerald-950 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 border border-acs-gold-500/40">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-acs-gold-600/20 rounded-xl border border-acs-gold-500/40 text-acs-gold-400">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white">চলতি মাসের কিস্তির অবস্থা</h2>
                {metrics.currentMonthStatus === "PAID" ? (
                  <Badge variant="success">পরিশোধিত ও অনুমোদিত</Badge>
                ) : metrics.currentMonthStatus === "PENDING" ? (
                  <Badge variant="warning">যাচাইয়ের জন্য অপেক্ষমাণ</Badge>
                ) : (
                  <Badge variant="danger">অনাদায়ী (১-১০ তারিখ প্রদেয়)</Badge>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-1">
                আপনার মাসিক নির্ধারিত কিস্তি: <strong>{formatBDT(metrics.monthlyCommitment)}</strong> (
                {toBengaliNumerals(member.activeShares)} টি শেয়ার)। প্রতি মাসের ১–১০ তারিখের মধ্যে জমা দিন।
              </p>
            </div>
          </div>

          {metrics.currentMonthStatus !== "PAID" && (
            <Button
              variant="gold"
              onClick={() => setActiveTab("payment")}
              className="gap-2 font-bold shadow flex-shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>কিস্তি জমা প্রদান করুন</span>
            </Button>
          )}
        </div>

        {/* FINANCIAL SUMMARY METRIC CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="মোট পুঞ্জীভূত সঞ্চয়"
            value={formatBDT(metrics.totalAccumulatedSavings)}
            subtitle="ডিজিটাল পাস-বই অনুযায়ী জের"
            icon={<Wallet className="w-5 h-5" />}
          />

          <StatCard
            title="সক্রিয় শেয়ার সংখ্যা"
            value={`${toBengaliNumerals(member.activeShares)} টি শেয়ার`}
            subtitle={`মাসিক কিস্তি: ${formatBDT(metrics.monthlyCommitment)}`}
            icon={<Coins className="w-5 h-5" />}
          />

          <StatCard
            title="অর্জিত হালাল লভ্যাংশ"
            value={formatBDT(metrics.totalProfitEarned)}
            subtitle={
              member.fundType === "INVESTMENT"
                ? `৬০% সাধারণ শেয়ারহোল্ডার পুলে অর্জিত`
                : "সেভিংস ফান্ড (০% সুদ/মুনাফা)"
            }
            icon={<TrendingUp className="w-5 h-5" />}
          />

          <StatCard
            title="মুনাফার হার (Return on Spent)"
            value={`${toBengaliNumerals(metrics.returnOnSpentPercent)}%`}
            subtitle="বিনিয়োগকৃত মূলধনে অর্জিত গড় আয়"
            icon={<Percent className="w-5 h-5" />}
          />
        </div>

        {/* TABS NAVIGATION */}
        <div className="flex border-b border-slate-200 gap-4 overflow-x-auto pb-1 text-sm font-semibold">
          <button
            onClick={() => setActiveTab("passbook")}
            className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === "passbook"
                ? "border-acs-emerald-800 text-acs-emerald-950 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>ডিজিটাল পাস-বই</span>
          </button>

          <button
            onClick={() => setActiveTab("payment")}
            className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === "payment"
                ? "border-acs-emerald-800 text-acs-emerald-950 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>কিস্তি জমা প্রদান</span>
          </button>

          <button
            onClick={() => setActiveTab("returns")}
            className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === "returns"
                ? "border-acs-emerald-800 text-acs-emerald-950 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>মুনাফা ও আয় বিবরণী</span>
          </button>

          <button
            onClick={() => setActiveTab("qard")}
            className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === "qard"
                ? "border-acs-emerald-800 text-acs-emerald-950 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>কর্জে হাসানাহ যোগ্যতা</span>
          </button>
        </div>

        {/* TAB 1: DIGITAL PASSBOOK */}
        {activeTab === "passbook" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border-2 border-acs-emerald-900/40 shadow-sm overflow-hidden">
              {/* Passbook Header (Authentic Leatherette Aesthetic) */}
              <div className="bg-acs-emerald-950 text-white p-6 border-b-2 border-acs-gold-600 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-acs-gold-500 flex-shrink-0">
                    <Image src="/brand/acs_logo.jpg" alt="ACS Logo" fill sizes="48px" className="object-cover" />
                  </div>
                  <div>
                    <h3 className="text-lg font-normal">আল-ইফাদা ডিজিটাল পাস-বই</h3>
                    <p className="text-xs text-acs-gold-400 font-medium">“সঞ্চয় আজ সমৃদ্ধ আগামীর জন্য”</p>
                  </div>
                </div>

                <div className="text-right text-xs">
                  <span className="block text-slate-400">পাস-বই নম্বর</span>
                  <span className="text-base font-bold  text-acs-gold-400">
                    {member.passbookNumber || "PB-001"}
                  </span>
                </div>
              </div>

              {/* Passbook Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-acs-paper text-slate-700 text-xs uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">তারিখ</th>
                      <th className="py-3 px-4">বিবরণ / কিস্তি</th>
                      <th className="py-3 px-4 text-right">জমা (৳)</th>
                      <th className="py-3 px-4 text-right">উত্তোলন (৳)</th>
                      <th className="py-3 px-4 text-right">মোট স্থিতি / জের (৳)</th>
                      <th className="py-3 px-4 text-center">অনুমোদনের স্বাক্ষর</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {passbook.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500 text-sm">
                          এখনো কোন পাস-বই এন্ট্রি নেই। কিস্তি জমা দেওয়ার পর অ্যাডমিন অনুমোদন দিলে এখানে দৃশ্যমান হবে।
                        </td>
                      </tr>
                    ) : (
                      passbook.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4  text-xs text-slate-600">
                            {formatDate(entry.entryDate)}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-800">{entry.particulars}</td>
                          <td className="py-3.5 px-4 text-right font-bold text-acs-emerald-800 ">
                            {entry.depositAmount > 0 ? formatBDT(entry.depositAmount) : "—"}
                          </td>
                          <td className="py-3.5 px-4 text-right font-medium text-red-600 ">
                            {entry.withdrawalAmount > 0 ? formatBDT(entry.withdrawalAmount) : "—"}
                          </td>
                          <td className="py-3.5 px-4 text-right font-extrabold text-acs-slate-900  text-base">
                            {formatBDT(entry.runningBalance)}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="stamp-badge">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>যাচাইকৃত</span>
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Passbook Footer Rules Reminder */}
              <div className="bg-acs-paper p-4 text-xs text-slate-500 border-t border-slate-200 flex items-center justify-between">
                <span>সমবায় বিধান: পাস বই ও রেজিস্টার বই উভয় বইতেই জমা ও গ্রহণকারীর স্বাক্ষর বাধ্যতামূলক।</span>
                <span className="font-semibold text-acs-emerald-950">
                  সর্বমোট স্থিতি: {formatBDT(metrics.totalAccumulatedSavings)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PAYMENT SUBMISSION */}
        {activeTab === "payment" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Form */}
            <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-lg font-normal text-acs-slate-900 mb-1">মাসিক কিস্তি জমা ফরম</h3>
              <p className="text-xs text-slate-500 mb-6">
                বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্টে কিস্তি পরিশোধ করে TrxID ও স্লিপ নম্বর প্রদান করুন।
              </p>

              {submitSuccess && (
                <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-700" />
                  <span>{submitSuccess}</span>
                </div>
              )}

              {submitError && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
                  <span>{submitError}</span>
                </div>
              )}

              <form onSubmit={handlePaymentSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="কিস্তির মাস"
                    type="month"
                    value={installmentMonth}
                    onChange={(e) => setInstallmentMonth(e.target.value)}
                    required
                  />

                  <Input
                    label="জমার পরিমাণ (টাকা)"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    helperText={`নির্ধারিত কিস্তি: ${formatBDT(metrics.monthlyCommitment)}`}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="payment-method-select" className="text-sm font-semibold text-slate-700 block mb-1.5">
                    পেমেন্ট মাধ্যম নির্বাচন করুন
                  </label>
                  <select
                    id="payment-method-select"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-acs-gold-500 min-h-[44px]"
                  >
                    <option value="BKASH">বিকাশ (bKash Personal / Merchant)</option>
                    <option value="NAGAD">নগদ (Nagad)</option>
                    <option value="ROCKET">রকেট (Rocket)</option>
                    <option value="BANK_TRANSFER">ইসলামী ব্যাংক বাংলাদেশ (Bank Transfer)</option>
                    <option value="CASH">অফিস কাউন্টার (Cash Deposit)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="ট্রানজেকশন আইডি (TrxID) / স্লিপ নং"
                    placeholder="যেমন: BKS902188X"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                  />

                  <Input
                    label="প্রেরক অ্যাকাউন্ট / মোবাইল নং"
                    placeholder="০১৮XXXXXXXX"
                    value={senderAccount}
                    onChange={(e) => setSenderAccount(e.target.value)}
                  />
                </div>

                <Button type="submit" variant="primary" size="lg" className="w-full font-bold gap-2" isLoading={isSubmitting}>
                  <Send className="w-4 h-4" />
                  <span>পেমেন্ট সাবমিট করুন</span>
                </Button>
              </form>
            </div>

            {/* Official Payment Accounts Reference */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-acs-emerald-950 text-white p-6 rounded-2xl border border-acs-gold-500/40">
                <h4 className="text-sm font-normal text-acs-gold-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Building className="w-4 h-4" />
                  <span>অফিসিয়াল অ্যাকাউন্টের বিবরণ</span>
                </h4>

                <div className="space-y-4 text-xs">
                  <div className="bg-white/10 p-3.5 rounded-xl border border-white/10">
                    <strong className="block text-white text-sm">বিকাশ (bKash)</strong>
                    <span className="text-slate-300">নম্বর: </span>
                    <span className=" font-bold text-acs-gold-400">০১৮১১১১১১১১</span> (Send Money / Payment)
                    <p className="text-sm text-slate-400 mt-1">রেফারেন্সে আপনার মেম্বার আইডি লিখুন ({member.memberId})</p>
                  </div>

                  <div className="bg-white/10 p-3.5 rounded-xl border border-white/10">
                    <strong className="block text-white text-sm">নগদ (Nagad)</strong>
                    <span className="text-slate-300">নম্বর: </span>
                    <span className=" font-bold text-acs-gold-400">০১৭০০০০০০০০</span> (Personal)
                  </div>

                  <div className="bg-white/10 p-3.5 rounded-xl border border-white/10">
                    <strong className="block text-white text-sm">ইসলামী ব্যাংক বাংলাদেশ লিঃ</strong>
                    <p className="text-slate-300">অ্যাকাউন্ট নাম: Al-Ifada Co-operative Society</p>
                    <p className="text-slate-300">অ্যাকাউন্ট নং: <span className=" font-bold text-acs-gold-400">২০৫০১১৮৮৩৯০০১</span></p>
                    <p className="text-slate-400 text-sm">শাখা: প্রিন্সিপাল ব্রাঞ্চ</p>
                  </div>
                </div>
              </div>

              {/* Past Submissions Quick List */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <h4 className="text-sm font-normal text-slate-800 mb-3">সাম্প্রতিক পেমেন্ট ইতিহাস</h4>
                {payments.length === 0 ? (
                  <p className="text-xs text-slate-500">কোন সাম্প্রতিক পেমেন্ট পাওয়া যায়নি।</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {payments.slice(0, 3).map((p) => (
                      <div key={p.id} className="p-3 bg-slate-50 rounded-lg flex items-center justify-between border border-slate-100">
                        <div>
                          <span className="font-bold text-slate-800">{p.installmentMonth}</span>
                          <span className="block text-sm text-slate-500 ">
                            {p.paymentMethod} • {p.transactionId || "ক্যাশ"}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-900 block">{formatBDT(p.amount)}</span>
                          {p.status === "VERIFIED" ? (
                            <Badge variant="success">অনুমোদিত</Badge>
                          ) : p.status === "PENDING" ? (
                            <Badge variant="warning">অপেক্ষমাণ</Badge>
                          ) : (
                            <Badge variant="danger">বাতিল</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: RETURNS ON SPENT */}
        {activeTab === "returns" && (
          <div className="space-y-6">
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-slate-100">
                <div>
                  <h3 className="text-xl font-normal text-acs-slate-900">হালাল বিনিয়োগ ও রিটার্ন বিবরণী (Return on Spent)</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    শরীয়াহভিত্তিক ব্যবসায় অর্জিত মুনাফা ও আপনার শেয়ার অনুযায়ী পুঞ্জীভূত লাভ।
                  </p>
                </div>
                <div className="bg-acs-gold-50 border border-acs-gold-400/80 p-3.5 rounded-xl text-right">
                  <span className="text-xs text-acs-gold-800 font-semibold block">মোট অর্জিত লভ্যাংশ</span>
                  <div className="text-2xl font-black text-acs-gold-800 ">
                    {formatBDT(metrics.totalProfitEarned)}
                  </div>
                </div>
              </div>

              {member.fundType !== "INVESTMENT" ? (
                <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <Info className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <h4 className="font-normal text-slate-800 text-sm">আপনি ACS Savings Fund-এর সদস্য</h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                    সেভিংস ফান্ডের সদস্যদের মূলধন ১০০% নিরাপদ সংরক্ষিত থাকে কিন্তু কোন প্রকার লভ্যাংশ বা মুনাফা
                    প্রদান করা হয় না (সুদমুক্ত নীতি)।
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Calculation Transparency Formula */}
                  <div className="bg-acs-paper p-5 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-2">
                    <strong className="text-acs-emerald-950 font-bold block text-sm">
                      শরীয়াহ অনুযায়ী মুনাফা বণ্টন সূত্র:
                    </strong>
                    <p>
                      ১. আল-ইফাদার ব্যবসায়ে ত্রৈমাসিক/বার্ষিক মোট অর্জিত নীট মুনাফা হিসাব করা হয়। <br />
                      ২. মোট মুনাফার <strong>৪০%</strong> উন্নয়ন তহবিল ও পরিচালনা পরিষদ কর্তন করে। <br />
                      ৩. অবশিষ্ট <strong>৬০%</strong> সকল সক্রিয় শেয়ারহোল্ডারদের মধ্যে শেয়ারের সংখ্যা অনুযায়ী সমানুপাতিক
                      হারে বণ্টন করা হয়।
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-bold border-b border-slate-200">
                        <tr>
                          <th className="py-3 px-4">তারিখ</th>
                          <th className="py-3 px-4">বণ্টন চক্রের বিবরণ</th>
                          <th className="py-3 px-4 text-center">শেয়ার সংখ্যা</th>
                          <th className="py-3 px-4 text-right">প্রাপ্ত মুনাফা (৳)</th>
                          <th className="py-3 px-4 text-center">স্ট্যাটাস</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="py-3.5 px-4  text-xs text-slate-600">০১ অক্টো ২০২৬</td>
                          <td className="py-3.5 px-4 font-medium text-slate-800">
                            তৃতীয় প্রান্তিক (Q3) ২০২৬ ব্যবসায়িক লভ্যাংশ বণ্টন (মুরাবাহা ও মুদারাবা ট্রেড)
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-slate-800 ">
                            {toBengaliNumerals(member.activeShares)} টি
                          </td>
                          <td className="py-3.5 px-4 text-right font-extrabold text-acs-gold-800  text-base">
                            {formatBDT(metrics.totalProfitEarned)}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="stamp-badge-gold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>ক্রেডিট সম্পন্ন</span>
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: QARD HASAN STATUS */}
        {activeTab === "qard" && (
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm max-w-3xl space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-acs-gold-50 rounded-xl border border-acs-gold-400 text-acs-gold-700">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-normal text-acs-slate-900">কর্জে হাসানাহ (সুদমুক্ত ঋণ) ট্র্যাকার</h3>
                <p className="text-xs text-slate-500">বিনা সুদে ঋণ গ্রহণের যোগ্যতা ও সময়সীমা</p>
              </div>
            </div>

            {/* Seniority Progress */}
            <div className="bg-acs-paper p-5 rounded-xl border border-slate-200 space-y-3">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-700">
                <span>সদস্যতার মেয়াদ (শর্ত: কমপক্ষে ১ বছর / ১২ মাস পূর্ণ হতে হবে)</span>
                <span className="text-acs-emerald-800 font-bold ">
                  {toBengaliNumerals(metrics.qardStatus.monthsActive)} / ১২ মাস
                </span>
              </div>
              <div className="w-full bg-slate-200 h-3.5 rounded-full overflow-hidden">
                <div
                  className="bg-acs-emerald-800 h-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, (metrics.qardStatus.monthsActive / 12) * 100)}%`,
                  }}
                />
              </div>
              <div className="flex justify-between text-sm text-slate-500">
                <span>যোগদানের তারিখ: {formatDate(member.joinedDate)}</span>
                <span>
                  {metrics.qardStatus.isEligible
                    ? "যোগ্যতা অর্জিত হয়েছে"
                    : `আর মাত্র ${toBengaliNumerals(12 - metrics.qardStatus.monthsActive)} মাস পর আবেদন করা যাবে`}
                </span>
              </div>
            </div>

            {/* Limit Calculation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <span className="text-sm text-slate-500 block uppercase">সর্বোচ্চ সম্ভাব্য ঋণ সীমা (৫০%)</span>
                <div className="text-2xl font-bold text-acs-emerald-950 mt-1">
                  {formatBDT(metrics.qardStatus.maxBorrowingLimit)}
                </div>
                <span className="text-sm text-slate-500 mt-1 block">আপনার জমাকৃত তহবিলের অর্ধেকাংশ</span>
              </div>

              <div className="p-4 rounded-xl border border-acs-gold-400 bg-acs-gold-50">
                <span className="text-sm text-acs-gold-800 block uppercase font-bold">সুদ ও অতিরিক্ত ফি</span>
                <div className="text-2xl font-bold text-acs-gold-800 mt-1">০% (সম্পূর্ণ সুদমুক্ত)</div>
                <span className="text-sm text-acs-gold-700 mt-1 block">আল্লাহর সন্তুষ্টির উদ্দেশ্যে উত্তম ঋণ</span>
              </div>
            </div>

            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800 leading-relaxed">
              <strong>বিশেষ দ্রষ্টব্য (নীতিমালা অনুসারে):</strong> কর্জে হাসানাহ সেবাটি এখনো আনুষ্ঠানিক প্রস্তুতিমূলক
              পর্যায়ে রয়েছে। পূর্ণাঙ্গ তহবিল গঠনের পর ১ বছর পূর্ণ হওয়া সদস্যদের জন্য আবেদন উন্মুক্ত করা হবে।
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
