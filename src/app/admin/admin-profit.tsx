"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChartNoAxesCombined, ReceiptText, Users, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { toBengaliNumerals } from "@/lib/utils";
import type { ProfitReport } from "@/lib/profit-report";
import { ProfitAnalytics } from "./profit-analytics";

const taka = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const card = "min-w-0 rounded-[14px] border border-slate-200 bg-white";
const cardHeader = "flex items-center gap-2.5 border-b border-slate-200 p-4 sm:px-6 sm:py-5";

export function AdminProfit({ initial }: { initial: { year: number; month: number; report: ProfitReport | null } }) {
  const [cycle, setCycle] = useState("");
  const [amount, setAmount] = useState("");
  const [draft, setDraft] = useState<{ title: string; total: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmationError, setConfirmationError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [revision, setRevision] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const total = Number(amount);
  const preview = Number.isFinite(total) && total > 0 ? total : 0;

  useEffect(() => {
    if (draft && !dialog.current?.open) dialog.current?.showModal();
  }, [draft]);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = cycle.trim();
    if (!title || !Number.isFinite(total) || total <= 0) {
      setError("বণ্টনের শিরোনাম ও সঠিক মুনাফার পরিমাণ লিখুন।");
      return;
    }
    setError("");
    setFeedback("");
    setConfirmationError("");
    setDraft({ title, total });
  }

  async function execute() {
    if (!draft || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setConfirmationError("");
    try {
      const response = await fetch("/api/v1/admin/profits/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cycleName: draft.title, totalGrossProfit: draft.total }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "লভ্যাংশ বণ্টন করা যায়নি।");
      setFeedback(`${toBengaliNumerals(data.summary.memberCount)} জন সদস্যের জন্য ৳${taka.format(data.summary.distributablePool60)} লভ্যাংশ বণ্টন করা হয়েছে।`);
      setCycle("");
      setAmount("");
      setRevision((value) => value + 1);
      dialog.current?.close();
    } catch (cause) {
      setConfirmationError(cause instanceof Error ? cause.message : "লভ্যাংশ বণ্টন করা যায়নি।");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {feedback && <p role="status" className="rounded-lg border border-acs-emerald-100 bg-acs-emerald-50 p-3 text-acs-emerald-900">{feedback}</p>}
      <div className="grid items-start gap-4 md:grid-cols-2 sm:gap-5">
        <section aria-labelledby="profit-form-title" className={card}>
          <header className={cardHeader}>
            <ReceiptText className="h-5 w-5 text-acs-emerald-800" aria-hidden="true" />
            <h2 id="profit-form-title" className="text-[21px] text-acs-emerald-950 sm:text-2xl">বণ্টনের তথ্য</h2>
          </header>
          <form onSubmit={review} className="space-y-5 p-4 sm:p-6">
            <Input id="profit-cycle" label="বণ্টনের শিরোনাম" value={cycle} onChange={(event) => setCycle(event.target.value)}
              placeholder="যেমন নভেম্বর লভ্যাংশ বণ্টন" required />
            <Input id="profit-amount" label="মোট নিট মুনাফা" type="number" inputMode="decimal" min="0.01" step="0.01"
              value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="০.০০"
              leftIcon={<span aria-hidden="true">৳</span>} required />
            {error && <p role="alert" className="text-red-800">{error}</p>}
            <div className="flex justify-end">
              <Button type="submit" className="gap-2">বণ্টন পর্যালোচনা করুন <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
            </div>
          </form>
        </section>

        <section aria-labelledby="profit-preview-title" className={card}>
          <header className={cardHeader}>
            <ChartNoAxesCombined className="h-5 w-5 text-acs-emerald-800" aria-hidden="true" />
            <h2 id="profit-preview-title" className="text-[21px] text-acs-emerald-950 sm:text-2xl">বণ্টনের হিসাব</h2>
          </header>
          <div className="space-y-4 p-4 sm:p-6">
            <p className="text-slate-600">মোট নিট মুনাফা <strong className="mt-1 block break-words text-3xl font-semibold text-acs-emerald-950 sm:text-4xl">৳{taka.format(preview)}</strong></p>
            <div aria-hidden="true" className="grid h-2 grid-cols-[2fr_3fr] gap-1 overflow-hidden rounded-full">
              <span className="bg-acs-gold-600" /><span className="bg-acs-emerald-800" />
            </div>
            <dl aria-live="polite" className="divide-y divide-slate-100">
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full bg-acs-gold-600" aria-hidden="true" />উন্নয়ন ও ব্যবস্থাপনা তহবিল · ৪০%</dt>
                <dd className="break-all text-right font-semibold">৳{taka.format(preview * 0.4)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full bg-acs-emerald-800" aria-hidden="true" />সদস্যদের জন্য বণ্টন · ৬০%</dt>
                <dd className="break-all text-right font-semibold">৳{taka.format(preview * 0.6)}</dd>
              </div>
            </dl>
            <p className="flex items-start gap-2 rounded-lg bg-acs-emerald-50 px-3 py-2 text-sm text-acs-emerald-900">
              <Users className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />সক্রিয় বিনিয়োগ সদস্যরা তাঁদের শেয়ার অনুযায়ী লভ্যাংশ পাবেন।
            </p>
          </div>
        </section>
      </div>

      <ProfitAnalytics revision={revision} initial={initial} />

      <dialog
        ref={dialog}
        aria-labelledby="profit-confirmation-title"
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 backdrop:bg-slate-950/40 sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-2xl"
        onClose={() => setDraft(null)}
        onCancel={(event) => { if (busy) event.preventDefault(); }}
      >
        {draft && (
          <div className="space-y-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 id="profit-confirmation-title" className="text-xl text-acs-emerald-950 sm:text-2xl">লভ্যাংশ বণ্টন নিশ্চিত করুন</h2>
              <button type="button" aria-label="বন্ধ করুন" disabled={busy} onClick={() => dialog.current?.close()}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p className="break-words text-slate-700">{draft.title}</p>
            <dl className="divide-y divide-slate-100">
              {[
                { label: "মোট নিট মুনাফা", value: draft.total },
                { label: "উন্নয়ন ও ব্যবস্থাপনা তহবিল", value: draft.total * 0.4 },
                { label: "সদস্যদের জন্য বণ্টন", value: draft.total * 0.6 },
              ].map(({ label, value }) => (
                <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] gap-2 py-3">
                  <dt>{label}</dt><dd className="break-all text-right font-semibold">৳{taka.format(value)}</dd>
                </div>
              ))}
            </dl>
            {confirmationError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{confirmationError}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" disabled={busy} onClick={() => dialog.current?.close()}>ফিরে যান</Button>
              <Button type="button" isLoading={busy} onClick={() => void execute()}>বণ্টন নিশ্চিত করুন</Button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
