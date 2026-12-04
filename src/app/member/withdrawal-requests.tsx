"use client";

import { useRef, useState } from "react";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { withdrawalAmount, withdrawalDate, withdrawalStatusLabels,
  type WithdrawalItem, type WithdrawalsPage } from "@/lib/withdrawal-display";
import { PaymentReceipt, type PaymentReceiptData } from "./payment-receipt";
import { useMemberResource } from "./use-member-resource";

const path = "/api/v1/member/withdrawals";

export function WithdrawalRequests() {
  const first = useMemberResource<WithdrawalsPage>(path, true);
  const [more, setMore] = useState<WithdrawalsPage | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const submission = useRef<{ amountPoisha: number; id: string } | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceiptData | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const requests = [...first.data?.requests ?? [], ...more?.requests ?? []];
  const cursor = more ? more.nextCursor : first.data?.nextCursor;

  function refresh() {
    setMore(null);
    setError("");
    first.reload();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !first.data?.canSubmit) return;
    setSent(false);
    setError("");
    const value = amount.trim().replace(/,/g, "").replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
    const amountPoisha = Math.round(Number(value) * 100);
    if (!/^\d+(?:\.\d{1,2})?$/.test(value) || amountPoisha < 1 || amountPoisha > 2_147_483_647) {
      setError("উত্তোলনের সঠিক পরিমাণ লিখুন।");
      return;
    }
    setBusy(true);
    try {
      if (submission.current?.amountPoisha !== amountPoisha) submission.current = { amountPoisha, id: crypto.randomUUID() };
      const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountPoisha, submissionId: submission.current.id }) });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || "আবেদন জমা দেওয়া যায়নি। আবার চেষ্টা করুন।");
      }
      submission.current = null;
      setAmount("");
      setSent(true);
      refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "আবেদন জমা দেওয়া যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  async function loadMore() {
    if (!cursor || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${path}?before=${encodeURIComponent(cursor)}`, { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data: WithdrawalsPage = await response.json();
      setMore((previous) => ({ ...data, requests: [...previous?.requests ?? [], ...data.requests] }));
    } catch {
      setError("আগের আবেদনগুলো লোড করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  function openReceipt(request: WithdrawalItem) {
    const data = request.receipt;
    if (!data) return;
    setReceipt({
      title: "উত্তোলনের রসিদ", amountLabel: "উত্তোলনের পরিমাণ", approved: true,
      amount: withdrawalAmount(request.amountPoisha), filename: `${data.receiptId}.pdf`,
      status: <span className="text-sm font-semibold text-acs-emerald-800">টাকা পাঠানো হয়েছে</span>,
      fields: [
        { label: "রসিদ নম্বর", value: data.receiptId },
        { label: "সদস্যের নাম", value: data.memberName },
        { label: "সদস্য আইডি", value: data.memberCode },
        { label: "পাসবই নম্বর", value: data.passbookNumber ?? "—" },
        { label: "লেনদেন নম্বর", value: data.payoutReference },
        { label: "টাকা পাঠানোর তারিখ", value: withdrawalDate(data.settledAt) },
      ],
    });
  }

  return (
    <section aria-labelledby="withdrawal-heading" className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="withdrawal-heading" className="text-xl text-acs-emerald-950">উত্তোলনের আবেদন</h2>
        <Button type="button" variant="ghost" onClick={refresh} disabled={busy || first.loading}>হালনাগাদ করুন</Button>
      </div>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      {sent && <p role="status" className="text-sm text-acs-emerald-800">আবেদন জমা হয়েছে। এর অবস্থা এখানে দেখতে পাবেন।</p>}
      {first.loading ? <p role="status" className="text-sm text-slate-600">আবেদন লোড হচ্ছে…</p> : first.failed ? (
        <p role="alert" className="text-sm text-red-800">উত্তোলনের আবেদন লোড করা যায়নি। আবার হালনাগাদ করুন।</p>
      ) : (
        <>
          {first.data?.canSubmit ? (
            <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold text-acs-emerald-950">
                উত্তোলনের পরিমাণ (৳)
                <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal"
                  maxLength={16} required disabled={busy}
                  className="min-h-11 rounded-lg border border-slate-300 px-3 focus-visible:outline-acs-emerald-800" />
              </label>
              <Button type="submit" disabled={busy}>আবেদন জমা দিন</Button>
            </form>
          ) : <p className="text-sm text-slate-600">উত্তোলনের আবেদন দিতে সক্রিয় সদস্যপদ প্রয়োজন।</p>}
          {requests.length ? (
            <ul className="divide-y divide-slate-200 border-t border-slate-200">
              {requests.map((request) => (
                <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold text-acs-emerald-950">{withdrawalAmount(request.amountPoisha)} · {withdrawalStatusLabels[request.status] ?? request.status}</p>
                    <p className="text-sm text-slate-600">{withdrawalDate(request.submittedAt)}</p>
                    {request.reviewNote && <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{request.reviewNote}</p>}
                  </div>
                  {request.receipt && (
                    <Button type="button" variant="outline" aria-haspopup="dialog" className="gap-2" onClick={() => openReceipt(request)}>
                      <FileText className="h-4 w-4" aria-hidden="true" /> রসিদ দেখুন
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-600">এখনও কোনো আবেদন জমা হয়নি।</p>}
          {cursor && <Button type="button" variant="ghost" onClick={() => void loadMore()} disabled={busy}>আগের আবেদন দেখুন</Button>}
        </>
      )}
      <PaymentReceipt receipt={receipt} onClose={() => setReceipt(null)} dialogRef={dialog} />
    </section>
  );
}
