"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Copy,
  Landmark,
  X,
  Wallet,
  Calendar,
  Layers,
  CreditCard,
  Coins,
  Shield,
  TrendingUp,
  CheckCircle2,
  Clock,
  Printer,
  Check,
  User,
  FileText,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatBDT, toBengaliNumerals } from "@/lib/utils";
import { PaymentReceipt } from "./payment-receipt";
import { QardApplication } from "./qard-application";
import { MemberNavigation, memberViews, type MemberView } from "./member-navigation";
import { closeMemberDialog } from "./member-dialog";
import "./member-motion.css";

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
  transactionId: string | null;
  paymentType?: string;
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

type MemberTransaction = {
  id: string;
  kind: "payment" | "profit" | "withdrawal";
  date: string;
  title: string;
  amount: number;
  status: string;
  tone: "positive" | "pending" | "negative";
  details: { label: string; value: string }[];
};

const transactionTones = {
  positive: { amount: "text-acs-emerald-800", badge: "bg-acs-emerald-50 text-acs-emerald-800" },
  pending: { amount: "text-amber-800", badge: "bg-amber-50 text-amber-800" },
  negative: { amount: "text-red-700", badge: "bg-red-50 text-red-800" },
};

const transactionIcons = {
  payment: { Icon: ArrowDownLeft, style: "bg-acs-emerald-50 text-acs-emerald-800" },
  profit: { Icon: Coins, style: "bg-acs-gold-50 text-acs-gold-800" },
  withdrawal: { Icon: ArrowUpRight, style: "bg-red-50 text-red-700" },
};

const paymentOptions = [
  { method: "BKASH", logo: "/brand/payments/bkash.svg" },
  { method: "NAGAD", logo: "/brand/payments/nagad.svg" },
  { method: "ROCKET", logo: "/brand/payments/rocket.svg" },
  { method: "BANK_TRANSFER", logo: null },
] as const;

type PaymentMethod = (typeof paymentOptions)[number]["method"];
type ReceivingAccounts = Partial<Record<PaymentMethod, { label: string; value: string }[]>>;

const paymentMethods: Record<string, string> = {
  BKASH: "বিকাশ",
  NAGAD: "নগদ",
  ROCKET: "রকেট",
  BANK_TRANSFER: "ব্যাংক ট্রান্সফার",
  CASH: "নগদ টাকা",
};

function paymentLabel(status: PaymentStatus) {
  return status === "VERIFIED" ? "অনুমোদিত" : status === "PENDING" ? "যাচাই চলছে" : "অনুমোদন হয়নি";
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
      ? "অনুমোদন হয়নি"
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

function formatMemberAmount(amount: number) {
  return `৳${new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 }).format(amount)}`;
}

function transactionAmount(transaction: MemberTransaction) {
  const { amount, kind, tone } = transaction;
  const sign = kind === "withdrawal" || amount < 0 ? "−" : tone === "negative" || amount === 0 ? "" : "+";
  return `${sign}${formatMemberAmount(Math.abs(amount))}`;
}

function TransactionIcon({ kind }: { kind: MemberTransaction["kind"] }) {
  const { Icon, style } = transactionIcons[kind];
  return (
    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg sm:h-10 sm:w-10 ${style}`}>
      <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
    </span>
  );
}

function PassbookVerified() {
  return (
    <span className="inline-flex items-center gap-1 text-sm text-acs-emerald-800">
      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      যাচাইকৃত
    </span>
  );
}

function TransactionHistory({
  items,
  hasError,
  onRetry,
  onPassbook,
  onPayment,
}: {
  items: MemberTransaction[];
  hasError: boolean;
  onRetry: () => void;
  onPassbook: () => void;
  onPayment: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<MemberTransaction | null>(null);

  useEffect(() => {
    if (!selected) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [selected]);

  const openTransaction = (item: MemberTransaction) => {
    if (item.kind === "payment") {
      onPayment(item.id);
      return;
    }
    setSelected(item);
    dialog.current?.showModal();
  };

  return (
    <section aria-labelledby="transaction-history-title" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-2 border-b border-slate-200 px-4 py-3 sm:px-6">
        <h2 id="transaction-history-title" className="text-lg text-acs-emerald-950 sm:text-xl">
          লেনদেনের ইতিহাস
        </h2>
        <button
          type="button"
          onClick={onPassbook}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-acs-emerald-800 hover:underline"
        >
          <span>পাসবই দেখুন</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {hasError && (
        <div className="p-5">
          <ErrorPanel retry={onRetry} message="কিছু লেনদেন লোড করা যায়নি।" />
        </div>
      )}

      {items.length === 0 ? (
        <p className="p-6 text-sm text-slate-600">
          এখানে আপনার কিস্তি, মুনাফা ও উত্তোলনের তথ্য দেখা যাবে।
        </p>
      ) : (
        <>
          <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto_minmax(8rem,auto)_1rem] items-center gap-4 border-b border-slate-200 bg-acs-paper px-6 py-3 text-sm font-medium text-slate-600 md:grid">
            <span>তারিখ</span>
            <span>বিবরণ</span>
            <span className="w-28 text-right">টাকার পরিমাণ</span>
            <span className="text-right">অবস্থা</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={`${item.kind}-${item.id}`}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => openTransaction(item)}
                  className="grid min-h-[68px] w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-4 py-3 text-left hover:bg-acs-emerald-50 focus-visible:-outline-offset-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto_minmax(8rem,auto)_1rem] md:gap-4 md:px-6"
                >
                  <time dateTime={item.date} className="hidden text-sm text-slate-600 md:block">
                    {formatMemberDate(item.date)}
                  </time>
                  <span className="flex min-w-0 items-center gap-2">
                    <TransactionIcon kind={item.kind} />
                    <span className="min-w-0">
                      <strong className="block break-words leading-snug text-slate-900">{item.title}</strong>
                      <span className="mt-0.5 block text-xs text-slate-600 md:hidden">{formatMemberDate(item.date)}</span>
                    </span>
                  </span>
                  <span className="text-right">
                    <strong className={`block whitespace-nowrap tabular-nums md:w-28 ${transactionTones[item.tone].amount}`}>
                      {transactionAmount(item)}
                    </strong>
                    <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-xs ${transactionTones[item.tone].badge} md:hidden`}>
                      {item.status}
                    </span>
                  </span>
                  <span className="hidden justify-end md:flex">
                    <span className={`rounded px-2 py-0.5 text-sm ${transactionTones[item.tone].badge}`}>{item.status}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-600" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="transaction-detail-title"
        onClose={() => setSelected(null)}
        onCancel={(event) => {
          event.preventDefault();
          closeMemberDialog(event.currentTarget);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMemberDialog(event.currentTarget);
        }}
        className="member-dialog fixed inset-0 mx-auto mb-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/45 sm:m-auto sm:max-w-lg sm:rounded-xl"
      >
        <div className="px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 sm:p-6">
          <header className="mb-3 flex items-center justify-between gap-3">
            <h2 id="transaction-detail-title" className="text-xl text-acs-emerald-950 sm:text-2xl">লেনদেনের বিবরণ</h2>
            <button
              type="button"
              aria-label="লেনদেনের বিবরণ বন্ধ করুন"
              onClick={() => closeMemberDialog(dialog.current)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-acs-paper focus-visible:outline-2 focus-visible:outline-acs-emerald-800"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>

          {selected && (
            <>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-acs-emerald-50 p-3">
                <TransactionIcon kind={selected.kind} />
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-body text-base font-semibold leading-snug">{selected.title}</h3>
                  <p className="text-xs text-slate-600">টাকার পরিমাণ</p>
                </div>
                <strong className={`ml-auto whitespace-nowrap font-body text-xl tabular-nums sm:text-3xl ${transactionTones[selected.tone].amount}`}>
                  {transactionAmount(selected)}
                </strong>
              </div>

              <dl className="mt-3 divide-y divide-slate-100 text-sm">
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-slate-600">স্ট্যাটাস</dt>
                  <dd className={`rounded-md px-2 py-0.5 text-right text-xs font-medium ${transactionTones[selected.tone].badge}`}>
                    {selected.status}
                  </dd>
                </div>

                {[{ label: "তারিখ", value: formatMemberDate(selected.date) }, ...selected.details].map(({ label, value }) => (
                  <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-3 py-2.5">
                    <dt className="text-slate-600">{label}</dt>
                    <dd className="break-words text-right font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>
      </dialog>
    </section>
  );
}

function ProfitReturns({
  total,
  credits,
  loading,
  hasError,
  onRetry,
  onViewAll,
}: {
  total: number;
  credits: ProfitCredit[];
  loading: boolean;
  hasError: boolean;
  onRetry: () => void;
  onViewAll?: () => void;
}) {
  const shown = onViewAll ? credits.slice(0, 3) : credits;
  return (
    <section className="space-y-4" aria-labelledby="returns-heading">
      <h2 id="returns-heading" className="text-xl text-acs-emerald-950 sm:text-2xl">মুনাফার হিসাব</h2>
      <div className="flex items-start justify-between gap-3 rounded-xl border border-acs-emerald-100 bg-acs-emerald-50 p-4 sm:p-6">
        <div className="min-w-0">
          <p className="font-semibold text-acs-emerald-950">এ পর্যন্ত পাওয়া মুনাফা</p>
          <p className="mt-2 break-words text-3xl font-semibold tabular-nums text-acs-emerald-950 sm:text-5xl">
            {formatMemberAmount(total)}
          </p>
        </div>
        <TransactionIcon kind="profit" />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white px-4 sm:px-6" aria-labelledby="profit-history-heading">
        <h3 id="profit-history-heading" className="border-b border-slate-200 py-4 text-lg text-acs-emerald-950 sm:text-xl">
          মুনাফার ইতিহাস
        </h3>
        {hasError ? (
          <div className="py-4">
            <ErrorPanel retry={onRetry} message="মুনাফার হিসাব লোড করা যায়নি।" />
          </div>
        ) : !shown.length ? (
          <p className="py-4 text-sm text-slate-600" role="status">
            {loading ? "মুনাফার হিসাব লোড হচ্ছে..." : "এখনও কোনো মুনাফা দেওয়া হয়নি। মুনাফা যোগ হলে এখানে দেখা যাবে।"}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {shown.map((profit) => (
              <li key={profit.id} className="py-1">
                <details className="member-profit-disclosure group">
                  <summary className="flex min-h-[68px] cursor-pointer list-none items-center gap-2 rounded-lg px-1.5 py-2 hover:bg-acs-emerald-50 focus-visible:outline-2 focus-visible:outline-acs-emerald-800 sm:gap-3 sm:px-2 [&::-webkit-details-marker]:hidden">
                    <TransactionIcon kind="profit" />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-semibold leading-snug text-slate-900">{profit.distribution.cycleName}</span>
                      <time dateTime={profit.creditedAt} className="mt-0.5 block text-xs text-slate-600">
                        {formatMemberDate(profit.creditedAt)}
                      </time>
                    </span>
                    <strong className="shrink-0 whitespace-nowrap tabular-nums text-acs-emerald-800 sm:text-lg">
                      {profit.profitAmount > 0 ? "+" : ""}{formatMemberAmount(profit.profitAmount)}
                    </strong>
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-600 motion-safe:transition-transform motion-safe:duration-200 group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <dl className="mb-2 mt-1 divide-y divide-slate-200 rounded-lg bg-acs-emerald-50 px-3 text-sm sm:ml-14 sm:px-4">
                    <div className="flex items-center justify-between gap-2 py-2">
                      <dt className="text-slate-600">বণ্টনের সময় আপনার শেয়ার</dt>
                      <dd className="shrink-0 font-semibold text-slate-900">{toBengaliNumerals(profit.shareCount)}টি শেয়ার</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 py-2">
                      <dt className="text-slate-600">অবস্থা</dt>
                      <dd className="inline-flex items-center gap-1 text-right text-acs-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        মুনাফার হিসাবে যোগ হয়েছে
                      </dd>
                    </div>
                  </dl>
                </details>
              </li>
            ))}
          </ul>
        )}
        {onViewAll && !hasError && credits.length > shown.length && (
          <button type="button" onClick={onViewAll} className="flex min-h-11 w-full items-center justify-between gap-2 border-t border-slate-200 text-sm font-semibold text-acs-emerald-800 hover:underline">
            সব মুনাফা দেখুন
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </section>
    </section>
  );
}

export default function MemberDashboard() {
  const router = useRouter();
  const [view, setView] = useState<MemberView>("overview");
  const viewTransition = useRef<ViewTransition | null>(null);
  const viewChange = useRef(0);
  const [transitionFallback, setTransitionFallback] = useState(false);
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
  const paymentDialog = useRef<HTMLDialogElement>(null);
  const receiptDialog = useRef<HTMLDialogElement>(null);
  const [receiptPaymentId, setReceiptPaymentId] = useState<string | null>(null);
  const paymentHeading = useRef<HTMLHeadingElement>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [receivingAccounts, setReceivingAccounts] = useState<ReceivingAccounts>({});
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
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
          if (path === "payments") setReceivingAccounts({});
        } else if (path === "payments") {
          setPayments(result.value.payments ?? []);
          setReceivingAccounts(result.value.receivingAccounts ?? {});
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

  const showView = useCallback((next: MemberView, scrollToTop = false) => {
    const change = ++viewChange.current;
    const update = () => {
      setView(next);
      if (next !== "payments") setReceiptPaymentId(null);
    };
    const scroll = () => {
      if (scrollToTop) window.scrollTo({ top: 0, behavior: "instant" });
    };

    viewTransition.current?.skipTransition();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !document.startViewTransition) {
      setTransitionFallback(!document.startViewTransition && !reducedMotion);
      update();
      scroll();
      return;
    }

    const transition = document.startViewTransition(() => {
      if (change !== viewChange.current) return;
      flushSync(update);
      scroll();
    });
    viewTransition.current = transition;
    void transition.finished.then(() => {
      if (viewTransition.current === transition) viewTransition.current = null;
    }, () => {
      if (viewTransition.current === transition) viewTransition.current = null;
    });
  }, []);

  useEffect(() => {
    const readView = () => {
      const candidate = new URLSearchParams(window.location.search).get("view");
      return memberViews.find((item) => item.id === candidate)?.id ?? "overview";
    };
    setView(readView());
    const syncView = () => showView(readView());
    window.addEventListener("popstate", syncView);
    return () => {
      window.removeEventListener("popstate", syncView);
      viewChange.current += 1;
      viewTransition.current?.skipTransition();
    };
  }, [showView]);

  useEffect(() => {
    if (view === "payments" && paymentDialog.current?.open) paymentHeading.current?.focus();
  }, [paymentMethod, view]);

  const changeView = (next: MemberView) => {
    if (next === view && !viewTransition.current) return;
    window.history.pushState(null, "", next === "overview" ? "/member" : `/member?view=${next}`);
    showView(next, true);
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
    if (!paymentMethod || paymentBusy) return;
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
      setPaymentSuccess("কিস্তির তথ্য পাওয়া গেছে। যাচাই চলছে।");
      closeMemberDialog(paymentDialog.current);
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
        <div className="h-[66px] w-full border-b border-slate-200 bg-white lg:h-[74px]" />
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
        <div className="h-[66px] w-full border-b border-slate-200 bg-white lg:h-[74px]" />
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

  const transactions: MemberTransaction[] = payments.map((payment) => {
    const month = formatInstallmentMonth(payment.installmentMonth);
    const isInstallment = !payment.paymentType || payment.paymentType === "MONTHLY_INSTALLMENT";
    const title = isInstallment
      ? `${month} কিস্তি`
      : payment.paymentType === "PASSBOOK_FEE" ? "পাসবই ফি" : payment.paymentType === "ADVANCE" ? "অগ্রিম জমা" : "জমা";
    return {
      id: payment.id,
      kind: "payment",
      date: payment.submittedAt,
      title,
      amount: payment.amount,
      status: paymentLabel(payment.status),
      tone: payment.status === "VERIFIED" ? "positive" : payment.status === "PENDING" ? "pending" : "negative",
      details: [],
    };
  });

  for (const profit of profits) {
    transactions.push({
      id: profit.id,
      kind: "profit",
      date: profit.creditedAt,
      title: profit.distribution.cycleName,
      amount: profit.profitAmount,
      status: "মুনাফার হিসাবে যোগ হয়েছে",
      tone: "positive",
      details: [{ label: "শেয়ার সংখ্যা", value: toBengaliNumerals(profit.shareCount) }],
    });
  }

  for (const entry of passbook) {
    if (entry.withdrawalAmount <= 0) continue;
    transactions.push({
      id: entry.id,
      kind: "withdrawal",
      date: entry.entryDate,
      title: "উত্তোলন",
      amount: entry.withdrawalAmount,
      status: "কেটে নেওয়া হয়েছে",
      tone: "negative",
      details: [
        { label: "বিবরণ", value: entry.particulars },
        { label: "লেনদেনের পর স্থিতি", value: formatBDT(entry.runningBalance) },
      ],
    });
  }

  const receiptPayment = payments.find((payment) => payment.id === receiptPaymentId);

  transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className={`min-h-screen bg-acs-paper text-slate-800 ${dashboard.access ? "" : "pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0 print:pb-0"}`}>
      <MemberNavigation
        name={member.fullName}
        memberId={member.memberId}
        profile={[
          { label: "নাম", value: member.fullName },
          { label: "সদস্য আইডি", value: member.memberId },
          { label: "ফান্ডের ধরন", value: member.fundType === "INVESTMENT" ? "ইনভেস্টমেন্ট ফান্ড" : "সেভিংস ফান্ড" },
          { label: "পাসবই নম্বর", value: member.passbookNumber ?? "অপেক্ষমাণ" },
          { label: "যোগদানের তারিখ", value: formatMemberDate(member.joinedDate) },
          { label: "শেয়ার সংখ্যা", value: `${toBengaliNumerals(member.activeShares)}টি শেয়ার` },
        ]}
        view={view}
        canNavigate={!dashboard.access}
        showReturns={member.fundType === "INVESTMENT"}
        onNavigate={changeView}
        onLogout={logout}
      />

      {logoutError && (
        <div role="alert" className="mx-auto max-w-5xl px-5 pt-3 text-sm text-red-800">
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
        <main key={view} data-transition-fallback={transitionFallback || undefined} className={`member-view mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10 ${isPassbookView ? "print:max-w-none print:p-0" : ""}`}>
          {/* Accessible screen-reader heading */}
          <h1 className="sr-only">
            {view === "overview" ? "আপনার অ্যাকাউন্টের বিবরণ" : memberViews.find((item) => item.id === view)?.label} - {member.fullName}
          </h1>

          {/* NID Verification Alert */}
          {member.status === "PENDING" && (
            <section
              className="mb-7 rounded-xl border border-amber-300 bg-white p-6 shadow-sm sm:p-7"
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
                  <div className={`mt-6 grid grid-cols-1 gap-3 ${member.fundType === "INVESTMENT" ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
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

                    {member.fundType === "SAVINGS" && (
                      <div className="rounded-xl border border-white/15 bg-white/[0.06] p-3.5 sm:p-4">
                        <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-acs-emerald-100">
                          <CreditCard className="h-4 w-4 shrink-0 text-acs-gold-400" aria-hidden="true" />
                          <span>মাসিক কিস্তি</span>
                        </span>
                        <p className="mt-2 font-english text-sm sm:text-base font-bold text-white">
                          {formatBDT(member.monthlyCommitment)}
                        </p>
                      </div>
                    )}
                  </div>
                </section>

                {/* Current Month Window Card */}
                <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-7">
                  <div>
                    {/* Header: Title + Status Badge */}
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200/90 bg-emerald-50/50 text-emerald-800">
                          <Calendar className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-slate-900 leading-tight sm:text-lg">চলতি মাসের কিস্তি</h2>
                          <p className="mt-0.5 text-xs text-slate-500">{currentMonth}</p>
                        </div>
                      </div>
                      <StatusBadge status={metrics.currentMonthStatus} />
                    </div>

                    {/* Mint-bordered Inner Box (matching user design) */}
                    <div className="mt-5 rounded-2xl border border-emerald-200 bg-[#F3FDF9] p-5 sm:p-6">
                      <div className="flex items-center justify-between text-xs font-medium sm:text-sm">
                        <span className="text-slate-600">
                          {metrics.currentMonthStatus === "PAID"
                            ? "পরিশোধিত কিস্তির পরিমাণ"
                            : metrics.currentMonthStatus === "PENDING"
                            ? "যাচাইাধীন কিস্তির পরিমাণ"
                            : "নির্ধারিত কিস্তির পরিমাণ"}
                        </span>
                        <span className="text-slate-500">
                          {toBengaliNumerals(member.activeShares)}টি শেয়ার
                        </span>
                      </div>

                      <p className="mt-2.5 font-english text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                        {formatBDT(member.monthlyCommitment)}
                      </p>
                    </div>
                  </div>

                  {metrics.currentMonthStatus !== "PAID" && member.status === "ACTIVE" && (
                    <div className="mt-4">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => changeView("payments")}
                        className="w-full"
                      >
                        কিস্তি জমা দিন
                      </Button>
                    </div>
                  )}
                </section>
              </div>

              {member.fundType === "INVESTMENT" && (
                <ProfitReturns
                  total={metrics.totalProfitEarned}
                  credits={profits}
                  loading={loading}
                  hasError={detailErrors.includes("returns")}
                  onRetry={() => void load()}
                  onViewAll={() => changeView("returns")}
                />
              )}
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
            <div className="space-y-5">
              <section aria-labelledby="payments-heading" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 id="payments-heading" className="text-xl text-acs-emerald-950 sm:text-2xl">কিস্তি ও লেনদেন</h2>
                    <p className="mt-3 text-sm text-slate-600">কিস্তি দেওয়ার সময়</p>
                    <p className="font-semibold text-slate-900">প্রতি মাসের ১ থেকে ১০ তারিখ</p>
                  </div>
                  {member.status === "ACTIVE" ? (
                    <Button
                      type="button"
                      variant="primary"
                      aria-haspopup="dialog"
                      disabled={loading}
                      onClick={() => {
                        setPaymentSuccess(null);
                        setPaymentError(null);
                        setPaymentMethod(null);
                        setCopyStatus(null);
                        setTransactionId("");
                        setSenderAccount("");
                        setPaymentAmount(String(member.monthlyCommitment));
                        paymentDialog.current?.showModal();
                      }}
                    >
                      কিস্তি দিন
                    </Button>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => changeView("overview")}>
                      পরিচয়পত্র যাচাই করুন
                    </Button>
                  )}
                </div>
                {paymentSuccess && (
                  <p role="status" className="member-motion-enter mt-4 rounded-lg bg-acs-emerald-50 px-3 py-2 text-acs-emerald-800">
                    {paymentSuccess}
                  </p>
                )}
              </section>

              <TransactionHistory
                items={transactions}
                hasError={detailErrors.length > 0}
                onRetry={() => void load()}
                onPassbook={() => changeView("passbook")}
                onPayment={setReceiptPaymentId}
              />

              <PaymentReceipt
                dialogRef={receiptDialog}
                onClose={() => setReceiptPaymentId(null)}
                receipt={receiptPayment ? {
                  approved: receiptPayment.status === "VERIFIED",
                  amount: formatMemberAmount(receiptPayment.amount),
                  status: <StatusBadge status={receiptPayment.status} />,
                  fields: [
                    { label: "সদস্যের নাম", value: member.fullName },
                    { label: "সদস্য আইডি", value: member.memberId },
                    { label: "কিস্তির মাস", value: formatInstallmentMonth(receiptPayment.installmentMonth) },
                    { label: "তথ্য পাঠানোর তারিখ", value: formatMemberDate(receiptPayment.submittedAt) },
                    { label: "পেমেন্ট মাধ্যম", value: paymentMethods[receiptPayment.paymentMethod] ?? receiptPayment.paymentMethod },
                    ...(receiptPayment.transactionId ? [{ label: "ট্রানজেকশন আইডি (TrxID)", value: receiptPayment.transactionId }] : []),
                  ],
                  note: receiptPayment.status === "VERIFIED"
                    ? "এই কিস্তি পাসবইয়ে যোগ হয়েছে।"
                    : receiptPayment.status === "PENDING"
                    ? "কিস্তির তথ্য পাওয়া গেছে। যাচাই চলছে।"
                    : receiptPayment.rejectionReason ? `অনুমোদন না হওয়ার কারণ: ${receiptPayment.rejectionReason}` : undefined,
                  filename: `al-ifada-payment-${receiptPayment.id}.pdf`,
                } : null}
              />

              {member.status === "ACTIVE" && (
                <dialog
                  ref={paymentDialog}
                  aria-labelledby="payment-dialog-heading"
                  onClose={() => setPaymentMethod(null)}
                  onCancel={(event) => {
                    event.preventDefault();
                    if (!paymentBusy) closeMemberDialog(event.currentTarget);
                  }}
                  onClick={(event) => {
                    if (!paymentBusy && event.target === event.currentTarget) closeMemberDialog(event.currentTarget);
                  }}
                  className="member-dialog fixed inset-0 mx-auto mb-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/45 sm:m-auto sm:max-w-lg sm:rounded-xl"
                >
                  <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
                    <header className="flex items-center justify-between gap-3">
                      <h2 ref={paymentHeading} tabIndex={-1} id="payment-dialog-heading" className="text-xl text-acs-emerald-950 sm:text-2xl">
                        {paymentMethod ? `${paymentMethods[paymentMethod]} দিয়ে কিস্তি দিন` : "পেমেন্ট মাধ্যম বেছে নিন"}
                      </h2>
                      <button
                        type="button"
                        aria-label="পেমেন্টের পপআপ বন্ধ করুন"
                        disabled={paymentBusy}
                        onClick={() => closeMemberDialog(paymentDialog.current)}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-acs-paper disabled:opacity-60"
                      >
                        <X className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </header>

                    {!paymentMethod ? (
                      <ul className="member-motion-enter mt-4 space-y-2">
                        {paymentOptions.map((option) => (
                          <li key={option.method}>
                            <button
                              type="button"
                              aria-label={paymentMethods[option.method]}
                              onClick={() => setPaymentMethod(option.method)}
                              className="flex min-h-16 w-full items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-2 text-left hover:border-acs-emerald-800 hover:bg-acs-emerald-50"
                            >
                              {option.logo ? (
                                <Image src={option.logo} alt="" width={110} height={42} className="h-10 w-[110px] object-contain object-left" />
                              ) : (
                                <span className="inline-flex items-center gap-3 font-semibold">
                                  <Landmark className="h-6 w-6 text-acs-emerald-800" aria-hidden="true" />
                                  ব্যাংক ট্রান্সফার
                                </span>
                              )}
                              <ChevronRight className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="member-motion-enter" key={paymentMethod}>
                        <button
                          type="button"
                          disabled={paymentBusy}
                          onClick={() => {
                            setPaymentMethod(null);
                            setTransactionId("");
                            setSenderAccount("");
                            setPaymentError(null);
                            setCopyStatus(null);
                          }}
                          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-acs-emerald-800 hover:underline"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          মাধ্যম বদলান
                        </button>

                        <section className="rounded-lg bg-acs-emerald-50 p-4">
                          <h3 className="text-base text-acs-emerald-950">আল-ইফাদার পেমেন্টের তথ্য</h3>
                          {receivingAccounts[paymentMethod] ? (
                            <>
                              <dl className="mt-2 space-y-2 text-sm">
                                {receivingAccounts[paymentMethod].map(({ label, value }) => (
                                  <div key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                                    <dt className="text-slate-600">{label}</dt>
                                    <dd className="break-all font-semibold text-slate-900">{value}</dd>
                                  </div>
                                ))}
                              </dl>
                              <button
                                type="button"
                                onClick={async () => {
                                  const details = receivingAccounts[paymentMethod];
                                  if (!details) return;
                                  try {
                                    await navigator.clipboard.writeText(details.map(({ label, value }) => `${label}: ${value}`).join("\n"));
                                    setCopyStatus("পেমেন্টের তথ্য কপি হয়েছে।");
                                  } catch {
                                    setCopyStatus("কপি করা যায়নি। তথ্য নির্বাচন করে কপি করুন।");
                                  }
                                }}
                                className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-acs-emerald-800 hover:bg-white"
                              >
                                <Copy className="h-4 w-4" aria-hidden="true" />
                                কপি করুন
                              </button>
                              {copyStatus && <p role="status" className="mt-1 text-sm text-slate-700">{copyStatus}</p>}
                            </>
                          ) : (
                            <p className="mt-2 text-sm text-slate-700">
                              পেমেন্টের তথ্য জানতে সমিতির সঙ্গে যোগাযোগ করুন। টাকা পাঠিয়ে থাকলে নিচে তথ্য দিন।
                            </p>
                          )}
                        </section>

                        <h3 className="mt-5 text-xl text-acs-emerald-950">কিস্তির তথ্য দিন</h3>
                        <p className="mt-1 text-sm text-slate-600">টাকা পাঠানোর পর এই ফর্মটি পূরণ করুন।</p>
                        <form onSubmit={submitPayment} className="mt-4 grid grid-cols-2 gap-3">
                          <Input id="payment-month" label="কিস্তির মাস" type="month" value={installmentMonth}
                            onChange={(event) => setInstallmentMonth(event.target.value)} required />
                          <Input id="payment-amount" label="টাকার পরিমাণ" type="number" min="1" max="10000000" step="0.01"
                            inputMode="decimal" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} required />
                          <div className="col-span-2">
                            <Input id="payment-reference" label="ট্রানজেকশন আইডি (TrxID)" value={transactionId}
                              onChange={(event) => setTransactionId(event.target.value)} maxLength={100} required />
                          </div>
                          <div className="col-span-2">
                            <Input id="payment-sender" label="প্রেরকের নম্বর বা অ্যাকাউন্ট (ঐচ্ছিক)" value={senderAccount}
                              onChange={(event) => setSenderAccount(event.target.value)} maxLength={100} />
                          </div>
                          {paymentError && <p role="alert" className="col-span-2 text-sm text-red-800">{paymentError}</p>}
                          <Button type="submit" variant="primary" disabled={paymentBusy} className="col-span-2 min-h-11 w-full">
                            {paymentBusy ? "পাঠানো হচ্ছে..." : "কিস্তির তথ্য পাঠান"}
                          </Button>
                        </form>
                      </div>
                    )}
                  </div>
                </dialog>
              )}
            </div>
          )}

          {/* VIEW: RETURNS */}
          {view === "returns" && member.fundType === "INVESTMENT" && (
            <ProfitReturns
              total={metrics.totalProfitEarned}
              credits={profits}
              loading={loading}
              hasError={detailErrors.includes("returns")}
              onRetry={() => void load()}
            />
          )}

          {view === "returns" && member.fundType === "SAVINGS" && (
            <EmptyPanel message="সেভিংস ফান্ডে মুনাফা দেওয়া হয় না। আপনার সঞ্চয়ের হিসাব পাসবইয়ে দেখতে পাবেন।" />
          )}

          {/* VIEW: QARD */}
          {view === "qard" && (
            <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-4 sm:p-7">
              <h2 className="text-xl text-acs-emerald-950 sm:text-2xl">সুদমুক্ত ঋণ (কর্জে হাসানাহ)</h2>
              <p className="mt-2 text-sm text-slate-700">জরুরি প্রয়োজনে সদস্যদের জন্য এই সুদমুক্ত ঋণ সুবিধা। ১২ মাস নিয়মিত সঞ্চয় করলে জমার ৫০% পর্যন্ত ঋণ সুবিধা পাওয়া যাবে।</p>
              {member.fundType === "SAVINGS" ? (
                <div className="mt-6 border-t border-slate-200 pt-5 text-sm">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>সদস্যতার মেয়াদ</span>
                    <span>
                      {toBengaliNumerals(metrics.qardStatus.monthsActive)} /{" "}
                      {toBengaliNumerals(metrics.qardStatus.monthsRequired)} মাস
                    </span>
                  </div>
                  <div
                    className="mt-2 h-3 rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label="সদস্যতার সময়"
                    aria-valuenow={Math.min(metrics.qardStatus.monthsActive, metrics.qardStatus.monthsRequired)}
                    aria-valuemin={0}
                    aria-valuemax={metrics.qardStatus.monthsRequired}
                  >
                    <div
                      className="h-full rounded-full bg-acs-emerald-800 motion-safe:transition-[width] motion-safe:duration-200"
                      style={{ width: `${Math.min(100, (metrics.qardStatus.monthsActive / metrics.qardStatus.monthsRequired) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-4 text-xs text-slate-700">
                    বর্তমান সঞ্চয়ের ভিত্তিতে সম্ভাব্য ঋণসীমা:{" "}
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
              {member.fundType === "SAVINGS" && (
                member.status === "ACTIVE" ? (
                  <QardApplication name={member.fullName} memberId={member.memberId}
                    limit={metrics.qardStatus.maxBorrowingLimit} isEligible={metrics.qardStatus.isEligible} />
                ) : (
                  <p className="mt-4 text-sm text-slate-700">আবেদনের আগে জাতীয় পরিচয়পত্র যাচাই করুন।</p>
                )
              )}
            </section>
          )}
        </main>
      )}
    </div>
  );
}
