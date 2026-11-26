"use client";

import { useActionState } from "react";
import { reviewWithdrawal } from "./actions";

export function ReviewForm({ id }: { id: string }) {
  const [error, action, busy] = useActionState(reviewWithdrawal, null);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <label className="block text-sm font-semibold text-acs-emerald-950">
        সদস্যের জন্য পরবর্তী পদক্ষেপ
        <textarea name="note" required maxLength={500} rows={2} disabled={busy}
          className="mt-1 block w-full rounded-lg border border-slate-300 p-2 font-normal focus-visible:outline-acs-emerald-800" />
      </label>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <button disabled={busy} className="min-h-11 rounded-lg bg-acs-emerald-800 px-4 font-semibold text-white disabled:opacity-60">
        {busy ? "সংরক্ষণ হচ্ছে…" : "পর্যালোচনা সংরক্ষণ করুন"}
      </button>
    </form>
  );
}
