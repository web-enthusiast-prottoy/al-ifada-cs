"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, UserRound, X } from "lucide-react";
import { toBengaliNumerals } from "@/lib/utils";
import { PaymentRowsSkeleton } from "../admin-skeleton";

interface QardApplication {
  id: string;
  submittedAt: string;
  amountPoisha: number;
  repaymentMonths: number;
  reason: string;
  status: string;
  decisionReason: string | null;
  note: string;
  guarantorName: string;
  guarantorPhone: string;
  applicant: { fullName: string; memberId: string };
}

const dateFormat = new Intl.DateTimeFormat("bn-BD", { dateStyle: "long", timeZone: "Asia/Dhaka" });
const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const decisionLabels: Record<string, string> = {
  PENDING: "সিদ্ধান্তের অপেক্ষায়",
  APPROVED: "অনুমোদিত",
  REJECTED: "অনুমোদিত হয়নি",
};
const field = "h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-base text-slate-900 focus-visible:outline-acs-emerald-800";

export function QardApplications({
  applications, filters, reasons, months,
}: {
  applications: QardApplication[];
  filters: { q: string; reason: string; month: string };
  reasons: string[];
  months: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [loading, startTransition] = useTransition();
  const [selected, setSelected] = useState<QardApplication | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const decisionPending = useRef(false);
  const [savingDecision, setSavingDecision] = useState(false);
  const [decisionError, setDecisionError] = useState("");
  const filtered = !!(filters.q || filters.reason || filters.month);

  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const name of ["q", "reason", "month"]) {
      const value = String(values.get(name) ?? "").trim();
      if (value) params.set(name, value);
    }
    startTransition(() => router.push(params.size ? `/admin/qard?${params}` : "/admin/qard", { scroll: false }));
  }

  async function decide(event: FormEvent<HTMLFormElement>, application: QardApplication) {
    event.preventDefault();
    if (decisionPending.current) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status = submitter?.value;
    if (status !== "APPROVED" && status !== "REJECTED") return;
    const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
    if (status === "REJECTED" && !reason) {
      setDecisionError("অনুমোদন না করার কারণ লিখুন।");
      return;
    }

    decisionPending.current = true;
    setSavingDecision(true);
    setDecisionError("");
    try {
      const response = await fetch(`/api/v1/admin/qard/${application.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reason }),
      });
      if (!response.ok) throw new Error((await response.json()).error);
      setSelected({ ...application, status, decisionReason: status === "REJECTED" ? reason : null });
      router.refresh();
    } catch (error) {
      setDecisionError(error instanceof Error ? error.message : "সিদ্ধান্ত সংরক্ষণ করা যায়নি।");
    } finally {
      decisionPending.current = false;
      setSavingDecision(false);
    }
  }

  return (
    <>
      <form onSubmit={applyFilters} aria-label="আবেদন খোঁজ ও ফিল্টার" className="grid grid-cols-2 items-end gap-2 border-b border-slate-100 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(7rem,.34fr)_minmax(8rem,.34fr)]">
        <div className="relative col-span-2 min-w-0 sm:col-span-1">
          <label htmlFor="qard-search" className="sr-only">আবেদন খুঁজুন</label>
          <input id="qard-search" type="search" name="q" maxLength={160} defaultValue={filters.q}
            placeholder="সদস্যের নাম বা সদস্য আইডি" className={`${field} pr-11`} />
          <button type="submit" aria-label="খুঁজুন" className="absolute inset-y-0 right-0 grid min-h-11 w-11 place-items-center rounded-lg text-acs-emerald-800 hover:bg-acs-emerald-50">
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <select aria-label="ঋণের কারণ" name="reason" defaultValue={filters.reason} className={field} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
          <option value="">সব কারণ</option>
          {reasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
        </select>
        <select aria-label="আবেদনের মাস" name="month" defaultValue={filters.month} className={field} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
          <option value="">সব মাস</option>
          {months.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        {filtered && <Link href="/admin/qard" scroll={false} className="col-span-full inline-flex min-h-11 w-fit items-center rounded-lg px-2 font-semibold text-acs-emerald-800 hover:bg-acs-emerald-50">সব মুছুন</Link>}
      </form>

      {loading ? <PaymentRowsSkeleton label="আবেদন খোঁজা হচ্ছে" /> : applications.length === 0 ? (
        <p className="py-7 text-slate-600">{filtered ? "কোনো আবেদন মেলেনি।" : "এখনও কোনো আবেদন জমা পড়েনি।"}</p>
      ) : (
        <ul aria-busy={loading} className="divide-y divide-slate-100">
          {applications.map((application) => (
            <li key={application.id}>
              <button type="button" aria-haspopup="dialog" onClick={() => { setDecisionError(""); setSelected(application); }}
                className="grid min-h-[72px] w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-1 py-3 text-left hover:bg-acs-emerald-50/60 focus-visible:-outline-offset-2 min-[540px]:grid-cols-[minmax(0,1fr)_minmax(95px,0.8fr)_minmax(75px,0.45fr)_auto] sm:gap-x-4">
                <span className="col-start-1 row-start-1 flex min-w-0 items-center gap-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-acs-emerald-50 text-acs-emerald-800 sm:h-[34px] sm:w-[34px]">
                    <UserRound className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block break-words text-[15px] font-semibold leading-snug text-slate-900 sm:text-lg">{application.applicant.fullName}</strong>
                    <span className="block break-all text-[13px] text-slate-600">{application.applicant.memberId}</span>
                  </span>
                </span>
                <span className="col-start-1 row-start-2 min-w-0 break-words pl-[34px] text-[13px] text-slate-600 min-[540px]:col-start-2 min-[540px]:row-start-1 min-[540px]:pl-0">
                  <strong className="min-[540px]:block min-[540px]:text-base min-[540px]:text-slate-900">{application.reason}</strong>
                  <span aria-hidden="true" className="min-[540px]:hidden"> · </span>
                  <time dateTime={application.submittedAt}>{dateFormat.format(new Date(application.submittedAt))}</time>
                </span>
                <span className="col-start-2 row-span-2 row-start-1 text-right min-[540px]:col-start-3 min-[540px]:row-span-1">
                  <strong className="block whitespace-nowrap font-semibold text-slate-900 tabular-nums sm:text-lg">৳{amountFormat.format(application.amountPoisha / 100)}</strong>
                  <span className="block text-[13px] text-slate-600">{toBengaliNumerals(application.repaymentMonths)} মাস</span>
                </span>
                <span className="col-start-3 row-span-2 row-start-1 flex items-center justify-self-end gap-1.5 whitespace-nowrap text-sm font-semibold text-acs-emerald-800 min-[540px]:col-start-4 min-[540px]:row-span-1">
                  বিবরণ <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog ref={dialog} aria-labelledby="qard-detail-title" onCancel={(event) => { if (decisionPending.current) event.preventDefault(); }} onClose={() => setSelected(null)}
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 backdrop:bg-slate-950/40 sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-2xl">
        {selected && (
          <article className="space-y-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
            <header className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 id="qard-detail-title" className="text-xl text-acs-emerald-950 sm:text-2xl">আবেদনের বিবরণ</h2>
              <button type="button" aria-label="বিবরণ বন্ধ করুন" disabled={savingDecision} onClick={() => dialog.current?.close()}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-acs-emerald-50 px-3 py-3">
              <div><p className="break-words font-semibold">{selected.applicant.fullName}</p><p className="break-all text-sm text-slate-600">{selected.applicant.memberId}</p></div>
              <p className="text-2xl font-semibold text-acs-emerald-800">৳{amountFormat.format(selected.amountPoisha / 100)}</p>
            </div>
            <dl className="divide-y divide-slate-100 border-b border-slate-100">
              {[
                ["অবস্থা", decisionLabels[selected.status]],
                ["আবেদনের তারিখ", dateFormat.format(new Date(selected.submittedAt))],
                ["ফেরতের সময়", `${toBengaliNumerals(selected.repaymentMonths)} মাস`],
                ["ঋণের কারণ", selected.reason],
                ["জামিনদার", selected.guarantorName],
                ["জামিনদারের মোবাইল", selected.guarantorPhone],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-2 gap-2 py-2.5">
                  <dt className="text-slate-600">{label}</dt><dd className="break-words text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            {selected.note && (
              <div>
                <p className="font-semibold">সংক্ষিপ্ত বিবরণ</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-slate-600">{selected.note}</p>
              </div>
            )}
            {selected.decisionReason && <p className="whitespace-pre-wrap break-words text-slate-700">{selected.decisionReason}</p>}
            {selected.status === "PENDING" && (
              <form onSubmit={(event) => void decide(event, selected)} className="space-y-3 border-t border-slate-100 pt-4">
                <label className="block space-y-1">
                  <span className="font-semibold">অনুমোদন না করার কারণ</span>
                  <textarea name="reason" rows={2} maxLength={500} disabled={savingDecision} className={`${field} h-auto py-2`} />
                </label>
                {decisionError && <p role="alert" className="text-red-800">{decisionError}</p>}
                <div className="flex flex-wrap gap-2">
                  <button name="decision" value="APPROVED" type="submit" disabled={savingDecision}
                    className="min-h-11 rounded-lg bg-acs-emerald-800 px-3 font-semibold text-white disabled:opacity-60">অনুমোদন করুন</button>
                  <button name="decision" value="REJECTED" type="submit" disabled={savingDecision}
                    className="min-h-11 rounded-lg border border-slate-300 px-3 font-semibold text-red-800 disabled:opacity-60">অনুমোদন করবেন না</button>
                </div>
              </form>
            )}
          </article>
        )}
      </dialog>
    </>
  );
}
