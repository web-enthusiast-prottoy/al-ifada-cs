"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronRight, Search, SlidersHorizontal, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { isPaymentStatus, paymentStatuses } from "@/lib/admin-payment-status";
import { toBengaliNumerals } from "@/lib/utils";
import type { getAdminPayments } from "@/lib/admin-payments";
import { PaymentRowsSkeleton } from "./admin-skeleton";

type PaymentPage = Awaited<ReturnType<typeof getAdminPayments>>;
type AdminPayment = PaymentPage["payments"][number];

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
const emptyFilters = { method: "", month: "", from: "", to: "", minimum: "", maximum: "", sort: "oldest" };
const filterField = "mt-1 h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-base text-slate-900 focus-visible:outline-acs-emerald-800";

function paymentMonth(month: string) {
  const date = new Date(`${month}-01T00:00:00+06:00`);
  return Number.isNaN(date.getTime()) ? month : monthFormat.format(date);
}

export function AdminPayments({ preview, initialPage, initialQuery }: {
  preview: boolean;
  initialPage?: PaymentPage | null;
  initialQuery: string;
}) {
  const router = useRouter();
  const statusInput = useSearchParams().get("status");
  const status = preview ? "PENDING" : isPaymentStatus(statusInput) ? statusInput : "";
  const [loaded, setLoaded] = useState<{ request: string; initialPage?: PaymentPage | null; page: PaymentPage | null } | null>(null);
  const [initialInvalidated, setInitialInvalidated] = useState(false);
  const [paging, setPaging] = useState({ key: "", page: 1 });
  const [selected, setSelected] = useState<AdminPayment | null>(null);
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

  const filterCount = [filters.method, filters.month, filters.from || filters.to, filters.minimum || filters.maximum].filter(Boolean).length;
  const narrowing = !!(query.trim() || filterCount);
  const invalidRange = !preview && (!!(filters.from && filters.to && filters.from > filters.to)
    || Number(filters.minimum) < 0 || Number(filters.maximum) < 0
    || (filters.minimum !== "" && filters.maximum !== "" && Number(filters.minimum) > Number(filters.maximum)));
  const params = new URLSearchParams();
  if (preview) params.set("preview", "1");
  else {
    if (status) params.set("status", status);
    if (query.trim()) params.set("q", query.trim());
    for (const [field, value] of Object.entries(filters)) {
      if (value) params.set(field, value);
    }
  }
  const key = params.toString();
  if (paging.key === key && paging.page > 1) params.set("page", String(paging.page));
  const queryString = params.toString();
  const request = `/api/v1/admin/payments?${queryString}`;
  const useInitial = initialPage !== undefined && queryString === initialQuery && !initialInvalidated;
  const result = loaded?.request === request && loaded.initialPage === initialPage
    ? loaded
    : useInitial ? { page: initialPage } : null;
  const currentPage = result?.page;
  const rows = invalidRange ? undefined : currentPage?.payments;
  const months = Array.from(new Set([filters.month, ...(loaded?.page?.months ?? [])])).filter(Boolean).sort().reverse();

  const loadPayments = useCallback(async (signal?: AbortSignal) => {
    if (invalidRange) return null;
    try {
      const response = await fetch(request, { cache: "no-store", signal });
      if (!response.ok) throw new Error();
      const page = await response.json() as PaymentPage;
      if (!signal?.aborted) setLoaded({ request, initialPage, page });
      return page;
    } catch {
      if (!signal?.aborted) setLoaded({ request, initialPage, page: null });
      return null;
    }
  }, [initialPage, invalidRange, request]);

  const searchDelay = query.trim() ? 170 : 0;
  const needsPayments = !result && !invalidRange;
  useEffect(() => {
    if (!needsPayments) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadPayments(controller.signal), searchDelay);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadPayments, needsPayments, searchDelay]);

  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  useEffect(() => {
    if (rejecting) reasonInput.current?.focus();
  }, [rejecting]);

  function openReview(payment: AdminPayment) {
    setActionError(null);
    setFeedback(null);
    setRejecting(false);
    setResolved(false);
    setSelected(payment);
  }

  async function decide(action: "verify" | "reject", reason?: string) {
    if (selected?.status !== "PENDING" || processing || resolved) return;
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
        const page = await loadPayments();
        if (page) {
          const current = page.payments.find(({ id }) => id === selected.id);
          if (current) setSelected(current);
          setResolved(current?.status !== "PENDING");
        }
        if (preview) router.refresh();
        else setInitialInvalidated(true);
      }
      if (!response.ok || !data.success) throw new Error(data.error ?? "পরিবর্তন সংরক্ষণ করা যায়নি।");

      setResolved(true);
      await loadPayments();
      dialog.current?.close();
      setFeedback(action === "verify" ? "কিস্তি অনুমোদন করা হয়েছে।" : "কিস্তি বাতিল করা হয়েছে।");
      if (preview) router.refresh();
      else setInitialInvalidated(true);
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

  function setFilter(field: keyof typeof emptyFilters, value: string) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  function goToPage(page: number) {
    queueHeading.current?.focus();
    setPaging({ key, page });
  }

  return (
    <section aria-labelledby="admin-queue-title" className="min-w-0 rounded-[14px] border border-slate-200 bg-white px-3.5 sm:px-6">
      <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-x-3 border-b border-slate-200 py-1 sm:min-h-[73px]">
        <h2 id="admin-queue-title" ref={queueHeading} tabIndex={-1} className="text-[21px] text-acs-emerald-950 sm:text-2xl">{preview ? "অপেক্ষমাণ কিস্তি" : "কিস্তির তালিকা"}</h2>
        {preview && (
          <Link href="/admin?view=payments&status=PENDING" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-acs-emerald-800 hover:underline">
            সব দেখুন <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>

      {!preview && (
        <div className="space-y-3 border-b border-slate-100 py-4">
          <nav aria-label="কিস্তির অবস্থা" className="flex flex-wrap gap-2">
            {([["", "সব"], ...Object.entries(paymentStatuses).map(([value, data]) => [value, data.label])]).map(([value, label]) => (
              <Link
                key={label}
                href={value ? `/admin?view=payments&status=${value}` : "/admin?view=payments"}
                aria-current={status === value ? "page" : undefined}
                scroll={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-transparent px-3 text-slate-700 hover:bg-slate-50 aria-[current=page]:border-acs-emerald-100 aria-[current=page]:bg-acs-emerald-50 aria-[current=page]:font-semibold aria-[current=page]:text-acs-emerald-800"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-0 flex-[1_1_15rem]">
              <span className="sr-only">কিস্তি খুঁজুন</span>
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-600" aria-hidden="true" />
              <input
                type="search"
                maxLength={160}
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
          {currentPage && !invalidRange && (
            <p aria-live="polite" className="text-sm text-slate-600">
              {toBengaliNumerals(currentPage.count)}টি কিস্তি
            </p>
          )}
        </div>
      )}

      {feedback && <p role="status" className="mt-3 rounded-lg bg-acs-emerald-50 px-3 py-2 text-acs-emerald-900">{feedback}</p>}
      {result && !result.page && !invalidRange && (
        <div role="alert" className="py-3 text-red-800">
          <p>কিস্তির তালিকা লোড করা যায়নি।</p>
          <Button type="button" variant="ghost" onClick={() => void loadPayments()}>আবার চেষ্টা করুন</Button>
        </div>
      )}
      {!result && !invalidRange && <PaymentRowsSkeleton />}
      {rows?.length === 0 && (
        <p className="py-6 text-slate-600">
          {preview ? "কোনো কিস্তি যাচাইয়ের অপেক্ষায় নেই।" : narrowing ? "খোঁজ বা ফিল্টারের সঙ্গে কোনো কিস্তি মেলেনি।" : "এই তালিকায় কোনো কিস্তি নেই।"}
        </p>
      )}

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
                <span className="col-start-2 row-span-2 row-start-1 flex flex-col items-end gap-1 text-right min-[440px]:col-start-3 min-[440px]:row-span-1">
                  <strong className="whitespace-nowrap text-[16px] font-semibold tabular-nums sm:text-lg">৳{amountFormat.format(payment.amount)}</strong>
                  {!preview && <span className={`rounded px-1.5 py-0.5 text-[12px] ${paymentStatuses[payment.status].style}`}>{paymentStatuses[payment.status].label}</span>}
                </span>
                <span className="col-start-3 row-span-2 row-start-1 flex items-center justify-self-end gap-1.5 whitespace-nowrap text-[13px] font-semibold text-acs-emerald-800 min-[440px]:col-start-4 min-[440px]:row-span-1 sm:text-[15px]">
                  {payment.status === "PENDING" ? "পর্যালোচনা" : "বিবরণ"} <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!preview && currentPage && currentPage.pageCount > 1 && !invalidRange && (
        <nav aria-label="কিস্তির তালিকার পাতা" className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 py-3">
          <Button type="button" variant="ghost" disabled={currentPage.page <= 1} onClick={() => goToPage(currentPage.page - 1)}>আগের পাতা</Button>
          <span className="text-slate-600">{toBengaliNumerals(currentPage.page)} / {toBengaliNumerals(currentPage.pageCount)}</span>
          <Button type="button" variant="ghost" disabled={currentPage.page >= currentPage.pageCount} onClick={() => goToPage(currentPage.page + 1)}>পরের পাতা</Button>
        </nav>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="payment-review-title"
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 backdrop:bg-slate-950/40 sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-2xl"
        onClose={() => {
          setSelected(null);
          if (resolved || !rows?.some(({ id }) => id === selected?.id)) queueHeading.current?.focus();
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
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <p className="text-2xl font-semibold text-acs-emerald-950">৳{amountFormat.format(selected.amount)}</p>
                <span className={`rounded px-2 py-1 text-sm ${paymentStatuses[selected.status].style}`}>{paymentStatuses[selected.status].label}</span>
              </div>
            </div>
            <dl className="divide-y divide-slate-100">
              {[
                ["সদস্যের মোবাইল", selected.member.phone],
                ["কিস্তির মাস", paymentMonth(selected.installmentMonth)],
                ["জমার সময়", fullDate.format(new Date(selected.submittedAt))],
                ["পেমেন্ট মাধ্যম", paymentMethods[selected.paymentMethod] ?? selected.paymentMethod],
                ["ট্রানজেকশন আইডি", selected.transactionId],
                ["প্রেরকের নম্বর বা অ্যাকাউন্ট", selected.senderAccount],
                ...(selected.verifiedAt ? [["সিদ্ধান্তের সময়", fullDate.format(new Date(selected.verifiedAt))]] : []),
                ...(selected.status === "REJECTED" && selected.rejectionReason ? [["বাতিলের কারণ", selected.rejectionReason]] : []),
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-2 gap-2 py-2">
                  <dt className="text-slate-600">{label}</dt>
                  <dd className="break-words text-right font-semibold">{value || "—"}</dd>
                </div>
              ))}
            </dl>
            {actionError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-800">{actionError}</p>}
            {!resolved && selected.status === "PENDING" && (rejecting ? (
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
