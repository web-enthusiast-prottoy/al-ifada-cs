"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { verificationReasons } from "@/lib/member-verification";

const fieldClass = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900";

export function ReviewForm({ memberId, memberRevision, revision, inReview, reopen, approvalEnabled }: {
  memberId: string;
  memberRevision: string;
  revision: string | null;
  inReview: boolean;
  reopen: boolean;
  approvalEnabled: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshRequired, setRefreshRequired] = useState(false);
  const decision = inReview ? status : "IN_REVIEW";
  const requiresReason = decision === "CHANGES_REQUIRED" || decision === "REJECTED";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision || saving) return;
    const data = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/admin/members/${encodeURIComponent(memberId)}/verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: decision,
          expectedRevision: revision,
          expectedMemberRevision: memberRevision,
          reasonCode: data.get("reasonCode"),
          confirmed: data.get("confirmed") === "on",
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 409) setRefreshRequired(true);
        throw new Error(result?.error ?? "সিদ্ধান্ত সংরক্ষণ করা যায়নি।");
      }
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "সিদ্ধান্ত সংরক্ষণ করা যায়নি।");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 border-t border-slate-200 pt-3">
      {inReview && (
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          যাচাইয়ের সিদ্ধান্ত
          <select value={status} onChange={(event) => setStatus(event.target.value)} required
            disabled={saving || refreshRequired} className={fieldClass}>
            <option value="">সিদ্ধান্ত বেছে নিন</option>
            {approvalEnabled && <option value="APPROVED">সদস্যপদ সক্রিয় করুন</option>}
            <option value="CHANGES_REQUIRED">অতিরিক্ত তথ্য প্রয়োজন</option>
            <option value="REJECTED">আবেদন প্রত্যাখ্যান করুন</option>
          </select>
        </label>
      )}
      {requiresReason && (
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          সদস্যকে জানানোর কারণ
          <select name="reasonCode" required disabled={saving || refreshRequired} className={fieldClass}>
            <option value="">কারণ বেছে নিন</option>
            {Object.entries(verificationReasons).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </label>
      )}
      {decision === "APPROVED" && (
        <label className="flex min-h-11 items-center gap-2 text-sm text-slate-800">
          <input name="confirmed" type="checkbox" required disabled={saving || refreshRequired}
            className="h-4 w-4 shrink-0 accent-acs-emerald-800" />
          কার্যালয়ে অনুমোদিত প্রক্রিয়ায় সদস্যের পরিচয় যাচাই করেছি।
        </label>
      )}
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      {refreshRequired ? (
        <Button type="button" variant="outline" onClick={() => router.refresh()}>পাতা হালনাগাদ করুন</Button>
      ) : (
        <Button type="submit" isLoading={saving} disabled={!decision}>
          {inReview ? "সিদ্ধান্ত সংরক্ষণ করুন" : reopen ? "আবার পর্যালোচনা করুন" : "পর্যালোচনা শুরু করুন"}
        </Button>
      )}
    </form>
  );
}
