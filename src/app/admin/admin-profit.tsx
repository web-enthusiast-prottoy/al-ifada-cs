"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ReceiptText, Users, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { parseProfitPoisha, poishaToBdt, profitPeriod, splitProfitPoisha } from "@/lib/profit-report";
import type { ProfitProposalDetail, ProfitProposalSummary, ProfitReport } from "@/lib/profit-report";
import { ProfitAnalytics } from "./profit-analytics";

const taka = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const monthDate = new Intl.DateTimeFormat("bn-BD", { year: "numeric", month: "long", timeZone: "Asia/Dhaka" });
const count = new Intl.NumberFormat("bn-BD");
const card = "min-w-0 rounded-[14px] border border-slate-200 bg-white";
const cardHeader = "flex items-center gap-2.5 border-b border-slate-200 p-4 sm:px-6";
const statusLabels: Record<string, string> = {
  PENDING: "অনুমোদনের অপেক্ষায়", POSTED: "বণ্টন নথিভুক্ত", REJECTED: "ফেরত দেওয়া হয়েছে",
};

interface ProposalPage {
  proposals: ProfitProposalSummary[];
  hasMore: boolean;
}

async function profitRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1/admin/profits/${path}`, options);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || "লভ্যাংশের তথ্য লোড করা যায়নি।");
  return data as T;
}

function profitPost(body: object): RequestInit {
  return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

function Currency({ amount }: { amount: string }) {
  return <>৳{taka.format(Number(amount))}</>;
}

function Pagination({ page, hasMore, onChange }: { page: number; hasMore: boolean; onChange: (page: number) => void }) {
  if (page === 1 && !hasMore) return null;
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button type="button" variant="outline" disabled={page === 1} onClick={() => onChange(page - 1)}>আগের পাতা</Button>
      <span className="text-sm text-slate-600">পৃষ্ঠা {count.format(page)}</span>
      <Button type="button" variant="outline" disabled={!hasMore} onClick={() => onChange(page + 1)}>পরের পাতা</Button>
    </div>
  );
}

export function AdminProfit({ initial }: { initial: { year: number; month: number; report: ProfitReport | null } }) {
  const lastPeriod = profitPeriod(new Date(Date.UTC(initial.year, initial.month - 2, 15)));
  const [period, setPeriod] = useState(lastPeriod);
  const [cycleName, setCycleName] = useState("");
  const [sourceReference, setSourceReference] = useState("");
  const [amount, setAmount] = useState("");
  const [replaceRevision, setReplaceRevision] = useState<number>();
  const [page, setPage] = useState(1);
  const [queue, setQueue] = useState<ProposalPage | null>(null);
  const [queueError, setQueueError] = useState("");
  const [selection, setSelection] = useState<{ id: string; page: number } | null>(null);
  const [detail, setDetail] = useState<ProfitProposalDetail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [returning, setReturning] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"propose" | "approve" | "reject" | null>(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [revision, setRevision] = useState(0);
  const [reportRevision, setReportRevision] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const gross = parseProfitPoisha(amount) ?? 0n;
  const split = splitProfitPoisha(gross);

  useEffect(() => {
    const request = new AbortController();
    void profitRequest<ProposalPage>(`proposals?page=${page}`, { signal: request.signal })
      .then(setQueue)
      .catch((cause) => { if (!request.signal.aborted) setQueueError(cause.message); });
    return () => request.abort();
  }, [page, revision]);

  useEffect(() => {
    if (!selection) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    const request = new AbortController();
    void profitRequest<ProfitProposalDetail>(`proposals/${encodeURIComponent(selection.id)}?page=${selection.page}`, { signal: request.signal })
      .then(setDetail)
      .catch((cause) => { if (!request.signal.aborted) setDetailError(cause.message); });
    return () => request.abort();
  }, [selection]);

  function refresh() {
    setQueueError("");
    setQueue(null);
    setRevision((value) => value + 1);
  }

  function resetForm() {
    setPeriod(lastPeriod);
    setCycleName("");
    setSourceReference("");
    setAmount("");
    setReplaceRevision(undefined);
    setError("");
  }

  function selectDetail(id: string, detailPage = 1) {
    setDetail(null);
    setDetailError("");
    setSelection({ id, page: detailPage });
  }

  async function submitProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (gross === 0n) {
      setError("মুনাফার সঠিক পরিমাণ লিখুন।");
      return;
    }
    pending.current = true;
    setBusy("propose");
    setFeedback("");
    setError("");
    try {
      const result = await profitRequest<{ proposal: ProfitProposalSummary }>("proposals",
        profitPost({ period, cycleName, sourceReference, totalGrossProfit: poishaToBdt(gross), replaceRevision }));
      resetForm();
      setPage(1);
      refresh();
      setFeedback(result.proposal.status === "PENDING"
        ? "প্রস্তাব জমা হয়েছে। দ্বিতীয় অ্যাডমিনের অনুমোদনের অপেক্ষায় আছে।"
        : "এই প্রস্তাবের সিদ্ধান্ত ইতিমধ্যে নেওয়া হয়েছে। তালিকায় দেখুন।");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "প্রস্তাব জমা হয়নি।");
    } finally {
      pending.current = false;
      setBusy(null);
    }
  }

  async function decide(action: "approve" | "reject") {
    if (!detail || pending.current) return;
    if (action === "reject" && !note.trim()) {
      setDetailError("প্রস্তাব ফেরত দেওয়ার কারণ লিখুন।");
      return;
    }
    pending.current = true;
    setBusy(action);
    setDetailError("");
    setFeedback("");
    try {
      await profitRequest("execute", profitPost({ id: detail.id, revision: detail.revision, action, note }));
      dialog.current?.close();
      setFeedback(action === "approve" ? "মুনাফার বণ্টন নথিভুক্ত হয়েছে।" : "প্রস্তাব ফেরত দেওয়া হয়েছে।");
      if (action === "approve") setReportRevision((value) => value + 1);
      refresh();
    } catch (cause) {
      setDetailError(cause instanceof Error ? cause.message : "সিদ্ধান্ত সংরক্ষণ হয়নি।");
    } finally {
      pending.current = false;
      setBusy(null);
    }
  }

  function editReturned(proposal: ProfitProposalDetail) {
    setPeriod(proposal.period);
    setCycleName(proposal.cycleName);
    setSourceReference(proposal.sourceReference);
    setAmount(proposal.grossProfit);
    setReplaceRevision(proposal.revision);
    setError("");
    dialog.current?.close();
    requestAnimationFrame(() => titleInput.current?.focus());
  }

  const selected = selection?.id === detail?.id ? detail : null;

  return (
    <div className="space-y-5">
      {feedback && <p role="status" className="rounded-lg border border-acs-emerald-100 bg-acs-emerald-50 p-3 text-acs-emerald-900">{feedback}</p>}
      <div className="grid items-start gap-4 md:grid-cols-2 sm:gap-5">
        <section aria-labelledby="profit-form-title" className={card}>
          <header className={cardHeader}>
            <ReceiptText className="h-5 w-5 text-acs-emerald-800" aria-hidden="true" />
            <h2 id="profit-form-title" className="text-xl text-acs-emerald-950">{replaceRevision === undefined ? "নতুন বণ্টনের প্রস্তাব" : "প্রস্তাব সংশোধন"}</h2>
          </header>
          <form onSubmit={submitProposal} className="space-y-4 p-4 sm:p-6">
            <Input id="profit-period" label="হিসাবের মাস" type="month" max={lastPeriod} pattern="[0-9]{4}-(0[1-9]|1[0-2])"
              value={period} onChange={(event) => setPeriod(event.target.value)} readOnly={replaceRevision !== undefined} required />
            <Input id="profit-cycle" label="বণ্টনের শিরোনাম" ref={titleInput} value={cycleName}
              onChange={(event) => setCycleName(event.target.value)} minLength={2} maxLength={120} required />
            <Input id="profit-reference" label="অনুমোদিত হিসাবের রেফারেন্স" value={sourceReference}
              onChange={(event) => setSourceReference(event.target.value)} minLength={3} maxLength={120} required />
            <Input id="profit-amount" label="মোট নিট মুনাফা" inputMode="decimal" maxLength={15} value={amount}
              onChange={(event) => setAmount(event.target.value)} placeholder="০.০০"
              leftIcon={<span aria-hidden="true">৳</span>} required />
            {error && <p role="alert" className="text-red-800">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              {replaceRevision !== undefined && <Button type="button" variant="outline" disabled={Boolean(busy)} onClick={resetForm}>বাতিল</Button>}
              <Button type="submit" isLoading={busy === "propose"} disabled={Boolean(busy)}>
                প্রস্তাব জমা দিন <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </form>
        </section>
        <section aria-labelledby="profit-preview-title" className={card}>
          <header className={cardHeader}>
            <Users className="h-5 w-5 text-acs-emerald-800" aria-hidden="true" />
            <h2 id="profit-preview-title" className="text-xl text-acs-emerald-950">বণ্টনের হিসাব</h2>
          </header>
          <div className="p-4 sm:p-6">
            <dl aria-live="polite" className="divide-y divide-slate-100">
              {([
                ["মোট নিট মুনাফা", gross],
                ["উন্নয়ন ও ব্যবস্থাপনা তহবিল · ৪০%", split.fund],
                ["সদস্যদের জন্য বণ্টন · ৬০%", split.member],
              ] as const).map(([label, value]) => (
                <div key={label} className="flex flex-wrap justify-between gap-2 py-3">
                  <dt>{label}</dt><dd className="font-semibold tabular-nums"><Currency amount={poishaToBdt(value)} /></dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              জমা দেওয়ার সময় সক্রিয় বিনিয়োগ শেয়ারের হিসাব সংরক্ষণ হয়। দ্বিতীয় অ্যাডমিন পর্যালোচনা করে বণ্টন অনুমোদন করবেন।
            </p>
          </div>
        </section>
      </div>

      <section aria-labelledby="profit-queue-title" className={card}>
        <header className={cardHeader}><h2 id="profit-queue-title" className="text-xl text-acs-emerald-950">বণ্টনের প্রস্তাব</h2></header>
        <div className="space-y-3 p-4 sm:p-6">
          {queueError ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p role="alert" className="text-red-800">{queueError}</p>
              <Button type="button" variant="outline" onClick={refresh}>আবার চেষ্টা করুন</Button>
            </div>
          ) : !queue ? <p role="status" className="text-slate-600">প্রস্তাব লোড হচ্ছে।</p> : (
            <>
              {queue.proposals.length === 0 ? <p className="text-slate-600">এ পাতায় কোনো প্রস্তাব নেই।</p> : (
                <ul className="divide-y divide-slate-100">
                  {queue.proposals.map((proposal) => (
                    <li key={proposal.id} className="grid gap-2 py-3 first:pt-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                      <div>
                        <h3 className="break-words font-semibold text-acs-emerald-950">{proposal.cycleName}</h3>
                        <p className="mt-0.5 text-sm text-slate-600">
                          {statusLabels[proposal.status]} · <Currency amount={proposal.grossProfit} /> · {date.format(new Date(proposal.proposedAt))}
                        </p>
                      </div>
                      <Button type="button" variant="outline" onClick={() => selectDetail(proposal.id)}>বিবরণ</Button>
                    </li>
                  ))}
                </ul>
              )}
              <Pagination page={page} hasMore={queue.hasMore} onChange={(nextPage) => { setQueue(null); setPage(nextPage); }} />
            </>
          )}
        </div>
      </section>

      <ProfitAnalytics revision={reportRevision} initial={initial} />

      <dialog ref={dialog} aria-labelledby="profit-review-title"
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-0 text-slate-900 backdrop:bg-slate-950/40 sm:inset-0 sm:m-auto sm:max-w-2xl sm:rounded-2xl"
        onClose={() => { setSelection(null); setDetail(null); setReturning(false); setNote(""); }}
        onCancel={(event) => { if (busy) event.preventDefault(); }}>
        <div className="space-y-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 id="profit-review-title" className="text-xl text-acs-emerald-950">বণ্টনের বিবরণ</h2>
            <Button type="button" variant="ghost" aria-label="বন্ধ করুন" disabled={Boolean(busy)} onClick={() => dialog.current?.close()}>
              <X className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
          {detailError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{detailError}</p>}
          {selected ? (
            <>
              <h3 className="break-words font-semibold text-acs-emerald-950">{selected.cycleName}</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 break-words text-sm">
                <div><dt className="text-slate-600">প্রস্তাবক</dt><dd>{selected.proposedByName}</dd></div>
                <div><dt className="text-slate-600">অবস্থা</dt><dd>{statusLabels[selected.status]}</dd></div>
                <div><dt className="text-slate-600">হিসাবের মাস</dt><dd>{monthDate.format(new Date(`${selected.period}-01T00:00:00+06:00`))}</dd></div>
                <div><dt className="text-slate-600">হিসাবের রেফারেন্স</dt><dd>{selected.sourceReference}</dd></div>
                <div><dt className="text-slate-600">উন্নয়ন ও ব্যবস্থাপনা তহবিল</dt><dd><Currency amount={selected.fundAmount} /></dd></div>
                <div><dt className="text-slate-600">সদস্যদের জন্য বণ্টন</dt><dd><Currency amount={selected.memberAmount} /></dd></div>
                <div><dt className="text-slate-600">মোট শেয়ার</dt><dd>{count.format(selected.eligibleShares)}</dd></div>
                <div><dt className="text-slate-600">বণ্টনের হিসাবে সদস্য</dt><dd>{count.format(selected.allocationCount)}</dd></div>
              </dl>
              {selected.decisionNote && <p className="break-words rounded-lg bg-amber-50 p-3 text-amber-950">{selected.decisionNote}</p>}
              <table className="w-full table-fixed border-t border-slate-100 text-sm">
                <thead className="text-slate-600">
                  <tr><th scope="col" className="py-2 text-left">সদস্য নম্বর</th><th scope="col" className="text-center">শেয়ার</th><th scope="col" className="text-right">প্রাপ্য মুনাফা</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selected.allocations.map(({ memberNumber, shareCount, amount: credit }) => (
                    <tr key={memberNumber}>
                      <td className="break-all py-2">{memberNumber}</td>
                      <td className="text-center">{count.format(shareCount)}</td>
                      <td className="break-words text-right"><Currency amount={credit} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {selection && <Pagination page={selection.page} hasMore={selected.hasMore} onChange={(newPage) => selectDetail(selected.id, newPage)} />}
              {selected.status === "PENDING" && (
                <div className="space-y-3 border-t border-slate-100 pt-3">
                  {!returning && <p className="text-sm text-slate-600">অনুমোদনের পর প্রাপ্য মুনাফা সদস্যদের হিসাবে দেখা যাবে। কার্যালয় হিসাব মিলিয়ে পরিশোধ করবে।</p>}
                  {returning && (
                    <label htmlFor="profit-decision-note" className="block text-sm font-semibold text-slate-800">
                      ফেরত দেওয়ার কারণ
                      <textarea id="profit-decision-note" rows={3} maxLength={500} value={note}
                        onChange={(event) => setNote(event.target.value)} disabled={Boolean(busy)}
                        className="mt-1 block w-full rounded-lg border border-slate-300 p-3 text-base font-normal focus-visible:outline-acs-gold-500" />
                    </label>
                  )}
                  <div className="flex flex-wrap justify-end gap-2">
                    {returning ? (
                      <>
                        <Button type="button" variant="outline" disabled={Boolean(busy)} onClick={() => { setReturning(false); setDetailError(""); }}>ফিরে যান</Button>
                        <Button type="button" variant="danger" isLoading={busy === "reject"} disabled={Boolean(busy)} onClick={() => void decide("reject")}>প্রস্তাব ফেরত দিন</Button>
                      </>
                    ) : (
                      <>
                        <Button type="button" variant="outline" disabled={Boolean(busy)} onClick={() => setReturning(true)}>ফেরতের কারণ লিখুন</Button>
                        {!selected.mine && <Button type="button" isLoading={busy === "approve"} disabled={Boolean(busy)} onClick={() => void decide("approve")}>অনুমোদন করে বণ্টন নথিভুক্ত করুন</Button>}
                      </>
                    )}
                  </div>
                </div>
              )}
              {selected.status === "REJECTED" && (
                <div className="flex justify-end">
                  <Button type="button" onClick={() => editReturned(selected)}>সংশোধন করে জমা দিন</Button>
                </div>
              )}
            </>
          ) : !detailError && <p role="status" className="text-slate-600">বিবরণ লোড হচ্ছে।</p>}
        </div>
      </dialog>
    </div>
  );
}
