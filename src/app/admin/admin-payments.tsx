"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Search, SlidersHorizontal, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toBengaliNumerals } from "@/lib/utils";

interface PendingPayment {
  id: string;
  installmentMonth: string;
  amount: number;
  paymentMethod: string;
  transactionId: string | null;
  senderAccount: string | null;
  submittedAt: string;
  member: {
    memberId: string;
    fullName: string;
    phone: string;
  };
}

const paymentMethods: Record<string, string> = {
  BKASH: "বিকাশ",
  NAGAD: "নগদ",
  ROCKET: "রকেট",
  BANK_TRANSFER: "ব্যাংক",
  CASH: "নগদ টাকা",
};

const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const shortDate = new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "long", timeZone: "Asia/Dhaka" });
const fullDate = new Intl.DateTimeFormat("bn-BD", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Dhaka" });
const monthFormat = new Intl.DateTimeFormat("bn-BD", { month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
const submittedDay = new Intl.DateTimeFormat("sv-SE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Dhaka" });
const emptyFilters = { method: "", month: "", from: "", to: "", minimum: "", maximum: "", sort: "oldest" };
const filterField = "mt-1 h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-base text-slate-900 focus-visible:outline-acs-emerald-800";

function searchText(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
}

function paymentMonth(month: string) {
  const date = new Date(`${month}-01T00:00:00+06:00`);
  return Number.isNaN(date.getTime()) ? month : monthFormat.format(date);
}

export function AdminPayments({ preview, onDecision }: { preview: boolean; onDecision: () => void }) {
  const [payments, setPayments] = useState<PendingPayment[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [selected, setSelected] = useState<PendingPayment | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [processing, setProcessing] = useState<"verify" | "reject" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [resolved, setResolved] = useState(false);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const queueHeading = useRef<HTMLHeadingElement>(null);
  const reasonInput = useRef<HTMLTextAreaElement>(null);

  async function loadPayments(signal?: AbortSignal) {
    setLoadError(false);
    try {
      const response = await fetch("/api/v1/admin/payments/pending", { cache: "no-store", signal });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.pendingPayments)) throw new Error();
      const queue = data.pendingPayments as PendingPayment[];
      if (!signal?.aborted) setPayments(queue);
      return queue;
    } catch {
      if (!signal?.aborted) setLoadError(true);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void loadPayments(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  useEffect(() => {
    if (rejecting) reasonInput.current?.focus();
  }, [rejecting]);

  function openReview(payment: PendingPayment) {
    setActionError(null);
    setFeedback(null);
    setRejecting(false);
    setResolved(false);
    setSelected(payment);
  }

  async function decide(action: "verify" | "reject", reason?: string) {
    if (!selected || processing || resolved) return;
    setProcessing(action);
    setActionError(null);
    try {
      const response = await fetch(`/api/v1/admin/payments/${selected.id}/${action}`, {
        method: "POST",
        ...(action === "reject" && {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason }),
        }),
      });
      const data = await response.json();
      if (response.status === 404 || response.status === 409) {
        const queue = await loadPayments();
        if (queue) setResolved(!queue.some(({ id }) => id === selected.id));
        onDecision();
      }
      if (!response.ok || !data.success) throw new Error(data.error ?? "পরিবর্তন সংরক্ষণ করা যায়নি।");

      setPayments((queue) => queue?.filter(({ id }) => id !== selected.id) ?? []);
      setResolved(true);
      dialog.current?.close();
      setFeedback(action === "verify" ? "কিস্তি অনুমোদন করা হয়েছে।" : "কিস্তি বাতিল করা হয়েছে।");
      onDecision();
      void loadPayments();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "পরিবর্তন সংরক্ষণ করা যায়নি।");
    } finally {
      setProcessing(null);
    }
  }

  function rejectPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
    if (!reason) {
      setActionError("বাতিলের কারণ লিখুন।");
      reasonInput.current?.focus();
      return;
    }
    void decide("reject", reason);
  }

  const terms = searchText(query).trim().split(/\s+/).filter(Boolean);
  const filterCount = [filters.method, filters.month, filters.from || filters.to, filters.minimum || filters.maximum].filter(Boolean).length;
  const narrowing = !!(terms.length || filterCount);
  const dateRangeInvalid = !!(filters.from && filters.to && filters.from > filters.to);
  const amountRangeInvalid = (filters.minimum !== "" && Number(filters.minimum) < 0)
    || (filters.maximum !== "" && Number(filters.maximum) < 0)
    || (filters.minimum !== "" && filters.maximum !== "" && Number(filters.minimum) > Number(filters.maximum));
  const invalidRange = dateRangeInvalid || amountRangeInvalid;
  const months = Array.from(new Set([filters.month, ...(payments ?? []).map((payment) => payment.installmentMonth)]))
    .filter(Boolean).sort().reverse();
  const rows = preview ? payments?.slice(0, 4) : payments?.filter((payment) => {
    if (invalidRange || (filters.method && payment.paymentMethod !== filters.method)
      || (filters.month && payment.installmentMonth !== filters.month)
      || (filters.minimum !== "" && payment.amount < Number(filters.minimum))
      || (filters.maximum !== "" && payment.amount > Number(filters.maximum))) return false;
    if (filters.from || filters.to) {
      const day = submittedDay.format(new Date(payment.submittedAt));
      if ((filters.from && day < filters.from) || (filters.to && day > filters.to)) return false;
    }
    if (!terms.length) return true;
    const { member, transactionId, senderAccount } = payment;
    const searchable = searchText([member.fullName, member.memberId, member.phone, transactionId, senderAccount].join(" "));
    return terms.every((term) => searchable.includes(term));
  });
  if (!preview && filters.sort !== "oldest" && rows) {
    rows.sort(filters.sort === "newest"
      ? (first, second) => second.submittedAt.localeCompare(first.submittedAt)
      : (first, second) => filters.sort === "highest" ? second.amount - first.amount : first.amount - second.amount);
  }

  function setFilter(field: keyof typeof emptyFilters, value: string) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  return (
    <section aria-labelledby="admin-queue-title" className="min-w-0 rounded-[14px] border border-slate-200 bg-white px-3.5 sm:px-6">
      <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-x-3 border-b border-slate-200 py-1 sm:min-h-[73px]">
        <h2 id="admin-queue-title" ref={queueHeading} tabIndex={-1} className="text-[21px] text-acs-emerald-950 sm:text-2xl">অপেক্ষমাণ কিস্তি</h2>
        {preview && (
          <Link href="/admin?view=payments" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-acs-emerald-800 hover:underline">
            সব দেখুন <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>

      {!preview && (
        <div className="space-y-3 border-b border-slate-100 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-0 flex-[1_1_15rem]">
              <span className="sr-only">কিস্তি খুঁজুন</span>
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-600" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="নাম, সদস্য আইডি, মোবাইল বা ট্রানজেকশন আইডি"
                className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base placeholder:text-slate-500 focus-visible:outline-acs-emerald-800"
              />
            </label>
            <Button
              type="button"
              variant="outline"
              aria-expanded={filtersOpen}
              aria-controls="payment-queue-filters"
              onClick={() => setFiltersOpen((open) => !open)}
              className="gap-2 border border-slate-300 px-3"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              ফিল্টার{filterCount > 0 && ` (${toBengaliNumerals(filterCount)})`}
            </Button>
            {(narrowing || filters.sort !== "oldest") && (
              <Button type="button" variant="ghost" onClick={() => { setQuery(""); setFilters(emptyFilters); }}>
                সব মুছুন
              </Button>
            )}
          </div>
          <div id="payment-queue-filters" hidden={!filtersOpen}>
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-acs-paper p-2.5 sm:grid-cols-3 sm:p-4 lg:grid-cols-4">
              <label className="min-w-0">পেমেন্ট মাধ্যম
                <select value={filters.method} onChange={(event) => setFilter("method", event.target.value)} className={filterField}>
                  <option value="">সব মাধ্যম</option>
                  {Object.entries(paymentMethods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="min-w-0">কিস্তির মাস
                <select value={filters.month} onChange={(event) => setFilter("month", event.target.value)} className={filterField}>
                  <option value="">সব মাস</option>
                  {months.map((month) => <option key={month} value={month}>{paymentMonth(month)}</option>)}
                </select>
              </label>
              <label className="min-w-0">জমার তারিখ থেকে
                <input type="date" value={filters.from} onChange={(event) => setFilter("from", event.target.value)} className={filterField} />
              </label>
              <label className="min-w-0">জমার তারিখ পর্যন্ত
                <input type="date" value={filters.to} onChange={(event) => setFilter("to", event.target.value)} className={filterField} />
              </label>
              <label className="min-w-0">সর্বনিম্ন টাকা
                <input type="number" min="0" step="0.01" value={filters.minimum} onChange={(event) => setFilter("minimum", event.target.value)} className={filterField} />
              </label>
              <label className="min-w-0">সর্বোচ্চ টাকা
                <input type="number" min="0" step="0.01" value={filters.maximum} onChange={(event) => setFilter("maximum", event.target.value)} className={filterField} />
              </label>
              <label className="min-w-0">সাজান
                <select value={filters.sort} onChange={(event) => setFilter("sort", event.target.value)} className={filterField}>
                  <option value="oldest">পুরোনো আগে</option>
                  <option value="newest">নতুন আগে</option>
                  <option value="highest">বেশি টাকা আগে</option>
                  <option value="lowest">কম টাকা আগে</option>
                </select>
              </label>
            </div>
          </div>
          {invalidRange && <p role="alert" className="text-sm text-red-800">শুরু ও শেষের তারিখ বা টাকার সীমা ঠিক করুন।</p>}
          {payments && narrowing && !invalidRange && (
            <p aria-live="polite" className="text-sm text-slate-600">
              {toBengaliNumerals(payments.length)}টির মধ্যে {toBengaliNumerals(rows?.length ?? 0)}টি কিস্তি
            </p>
          )}
        </div>
      )}

      {feedback && <p role="status" className="mt-3 rounded-lg bg-acs-emerald-50 px-3 py-2 text-acs-emerald-900">{feedback}</p>}
      {loadError && (
        <div role="alert" className="py-3 text-red-800">
          <p>কিস্তির তালিকা লোড করা যায়নি।</p>
          <Button type="button" variant="ghost" onClick={() => void loadPayments()}>আবার চেষ্টা করুন</Button>
        </div>
      )}
      {!loadError && (rows == null ? (
        <p role="status" className="py-6 text-slate-600">কিস্তির তালিকা লোড হচ্ছে...</p>
      ) : rows.length === 0 && (preview || !invalidRange) && (
        <p className="py-6 text-slate-600">{!preview && narrowing ? "খোঁজ বা ফিল্টারের সঙ্গে কোনো কিস্তি মেলেনি।" : "কোনো কিস্তি যাচাইয়ের অপেক্ষায় নেই।"}</p>
      ))}

      {!!rows?.length && (
        <ul className="divide-y divide-slate-100">
          {rows.map((payment) => (
            <li key={payment.id}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => openReview(payment)}
                className="grid min-h-[72px] w-full min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-1 py-3 text-left hover:bg-acs-emerald-50/60 focus-visible:-outline-offset-2 min-[440px]:grid-cols-[minmax(0,1fr)_minmax(56px,0.6fr)_auto_auto] sm:gap-x-4"
              >
                <span className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-slate-100 text-acs-emerald-800 sm:h-[34px] sm:w-[34px]">
                    <UserRound className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block break-words text-[15px] font-semibold leading-snug sm:text-lg">{payment.member.fullName}</strong>
                    <span className="block break-all text-[13px] leading-snug text-slate-600">{payment.member.memberId}</span>
                  </span>
                </span>
                <span className="col-start-1 row-start-2 pl-[30px] text-[13px] leading-snug text-slate-600 min-[440px]:col-start-2 min-[440px]:row-start-1 min-[440px]:pl-0">
                  <span className="min-[440px]:block min-[440px]:font-semibold min-[440px]:text-slate-800">{paymentMethods[payment.paymentMethod] ?? payment.paymentMethod}</span>
                  <span aria-hidden="true" className="min-[440px]:hidden"> · </span>
                  <time dateTime={payment.submittedAt}>{shortDate.format(new Date(payment.submittedAt))}</time>
                </span>
                <strong className="col-start-2 row-span-2 row-start-1 whitespace-nowrap text-right text-[16px] font-semibold tabular-nums min-[440px]:col-start-3 min-[440px]:row-span-1 sm:text-lg">
                  ৳{amountFormat.format(payment.amount)}
                </strong>
                <span className="col-start-3 row-span-2 row-start-1 flex items-center justify-self-end gap-1.5 whitespace-nowrap text-[13px] font-semibold text-acs-emerald-800 min-[440px]:col-start-4 min-[440px]:row-span-1 sm:text-[15px]">
                  পর্যালোচনা <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="payment-review-title"
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 backdrop:bg-slate-950/40 sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-2xl"
        onClose={() => {
          setSelected(null);
          if (resolved || !payments?.some(({ id }) => id === selected?.id)) queueHeading.current?.focus();
        }}
        onCancel={(event) => { if (processing) event.preventDefault(); }}
      >
        {selected && (
          <div className="space-y-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 id="payment-review-title" className="text-xl text-acs-emerald-950 sm:text-2xl">কিস্তির বিবরণ</h2>
              <button type="button" aria-label="বিবরণ বন্ধ করুন" disabled={!!processing} onClick={() => dialog.current?.close()} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="rounded-lg bg-acs-emerald-50 px-4 py-3">
              <p className="break-words font-semibold">{selected.member.fullName}</p>
              <p className="text-[14px] text-slate-600">{selected.member.memberId}</p>
              <p className="mt-1 text-2xl font-semibold text-acs-emerald-950">৳{amountFormat.format(selected.amount)}</p>
            </div>
            <dl className="divide-y divide-slate-100">
              {[
                ["সদস্যের মোবাইল", selected.member.phone],
                ["কিস্তির মাস", paymentMonth(selected.installmentMonth)],
                ["জমার সময়", fullDate.format(new Date(selected.submittedAt))],
                ["পেমেন্ট মাধ্যম", paymentMethods[selected.paymentMethod] ?? selected.paymentMethod],
                ["ট্রানজেকশন আইডি", selected.transactionId],
                ["প্রেরকের নম্বর বা অ্যাকাউন্ট", selected.senderAccount],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-2 gap-2 py-2">
                  <dt className="text-slate-600">{label}</dt>
                  <dd className="break-words text-right font-semibold">{value || "—"}</dd>
                </div>
              ))}
            </dl>
            {actionError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-800">{actionError}</p>}
            {!resolved && (rejecting ? (
              <form onSubmit={rejectPayment} className="space-y-3">
                <label className="block font-semibold" htmlFor="rejection-reason">বাতিলের কারণ</label>
                <textarea id="rejection-reason" name="reason" ref={reasonInput} required maxLength={500} rows={3} disabled={!!processing} className="block w-full rounded-lg border border-slate-300 p-2.5 focus-visible:outline-acs-emerald-800" />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button type="button" variant="ghost" disabled={!!processing} onClick={() => { setRejecting(false); setActionError(null); }}>ফিরে যান</Button>
                  <Button type="submit" variant="danger" isLoading={processing === "reject"}>বাতিল নিশ্চিত করুন</Button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" className="border-red-200 text-red-800 hover:bg-red-50" disabled={!!processing} onClick={() => { setActionError(null); setRejecting(true); }}>বাতিল</Button>
                <Button type="button" isLoading={processing === "verify"} onClick={() => void decide("verify")}>অনুমোদন ও স্বাক্ষর</Button>
              </div>
            ))}
          </div>
        )}
      </dialog>
    </section>
  );
}
