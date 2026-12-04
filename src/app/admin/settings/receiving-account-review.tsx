"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function ReceivingAccountReview({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function decide(decision: "APPROVED" | "REJECTED") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/admin/settings/receiving-accounts/" + encodeURIComponent(id), {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        setError(result?.error ?? "সিদ্ধান্ত সংরক্ষণ করা যায়নি।");
        return;
      }
      router.refresh();
    } catch {
      setError("সিদ্ধান্ত সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-3">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="outline" disabled={busy} onClick={() => void decide("REJECTED")}>প্রত্যাখ্যান করুন</Button>
        <Button type="button" isLoading={busy} onClick={() => void decide("APPROVED")}>তথ্য যাচাই করেছি, চালু করুন</Button>
      </div>
    </div>
  );
}
