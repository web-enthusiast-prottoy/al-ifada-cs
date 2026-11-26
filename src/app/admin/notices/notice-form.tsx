"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const field = "w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus-visible:outline-acs-emerald-800";

export function NoticeForm() {
  const router = useRouter();
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    busy.current = true;
    setSaving(true);
    setMessage(null);
    try {
      const result = await fetch("/api/v1/admin/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: data.get("title"), body: data.get("body") }),
      });
      if (!result.ok) throw new Error((await result.json()).error);
      form.reset();
      setMessage({ text: "নোটিশ প্রকাশ হয়েছে।" });
      router.refresh();
    } catch (error) {
      setMessage({ text: error instanceof Error && error.message ? error.message : "নোটিশ প্রকাশ করা যায়নি।", error: true });
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={publish} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <h2 className="text-xl text-acs-emerald-950">নতুন নোটিশ</h2>
      <label className="block space-y-1">
        <span className="font-semibold">শিরোনাম</span>
        <input className={field} name="title" required maxLength={120} disabled={saving} />
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">নোটিশের বিস্তারিত</span>
        <textarea className={field} name="body" required maxLength={2000} rows={5} disabled={saving} />
      </label>
      <button type="submit" disabled={saving} className="min-h-11 rounded-lg bg-acs-emerald-800 px-4 font-semibold text-white disabled:opacity-60">
        {saving ? "প্রকাশ হচ্ছে…" : "প্রকাশ করুন"}
      </button>
      {message && <p role={message.error ? "alert" : "status"} className={message.error ? "text-red-800" : "text-acs-emerald-800"}>{message.text}</p>}
    </form>
  );
}
