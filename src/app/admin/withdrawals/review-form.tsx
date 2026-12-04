"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { reviewWithdrawal } from "./actions";

const field = "mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus-visible:outline-acs-emerald-800";

export function ReviewForm({ id, approved }: { id: string; approved: boolean }) {
  const [error, action, busy] = useActionState(reviewWithdrawal, null);
  const [decision, setDecision] = useState(approved ? "SETTLE" : "APPROVE");
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  return (
    <form action={action} className="space-y-3 border-t border-slate-200 pt-3">
      <input type="hidden" name="id" value={id} />
      <label className="block text-sm font-semibold text-acs-emerald-950">
        সিদ্ধান্ত
        <select name="decision" value={decision} onChange={(event) => setDecision(event.target.value)} className={field} disabled={busy}>
          {approved ? <option value="SETTLE">টাকা পাঠানো নথিভুক্ত করুন</option> : <option value="APPROVE">অনুমোদন করুন</option>}
          <option value="REJECT">{approved ? "অনুমোদন বাতিল করুন" : "বাতিল করুন"}</option>
        </select>
      </label>
      {decision === "SETTLE" ? (
        <>
          <label className="block text-sm font-semibold text-acs-emerald-950">
            লেনদেন বা ভাউচার নম্বর
            <input name="payoutReference" value={reference} onChange={(event) => setReference(event.target.value)}
              required minLength={3} maxLength={100} spellCheck={false} className={field} disabled={busy} />
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm text-slate-800">
            <input type="checkbox" name="payoutConfirmed" value="yes" checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)} required className="h-4 w-4 accent-acs-emerald-800" disabled={busy} />
            সদস্যকে টাকা পাঠানো হয়েছে।
          </label>
        </>
      ) : (
        <label className="block text-sm font-semibold text-acs-emerald-950">
          {decision === "REJECT" ? "বাতিলের কারণ (সদস্য দেখতে পাবেন)" : "সদস্যের জন্য বার্তা (ঐচ্ছিক)"}
          <textarea name="note" value={note} onChange={(event) => setNote(event.target.value)} required={decision === "REJECT"}
            maxLength={500} rows={2} disabled={busy} className={field} />
        </label>
      )}
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <Button type="submit" isLoading={busy} variant={decision === "REJECT" ? "danger" : "primary"}>
        {decision === "SETTLE" ? "নিষ্পত্তি সংরক্ষণ করুন" : decision === "APPROVE" ? "আবেদন অনুমোদন করুন" : "বাতিল নিশ্চিত করুন"}
      </Button>
    </form>
  );
}
