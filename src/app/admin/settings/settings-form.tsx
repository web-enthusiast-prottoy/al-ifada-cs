"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { PortalSettings } from "@prisma/client";
import { CalendarDays, HandCoins, Save, Wallet } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

import { bankAccountFields, mobileAccountFields } from "@/lib/receiving-accounts";

const card = "min-w-0 rounded-[14px] border border-slate-200 bg-white";
const heading = "flex items-center gap-2.5 border-b border-slate-200 px-4 py-4 sm:px-6 sm:py-5";
const title = "text-[21px] text-acs-emerald-950 sm:text-2xl";

export function SettingsForm({ settings }: { settings: PortalSettings }) {
  const router = useRouter();
  const [savedRevision, setSavedRevision] = useState(settings.revision);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    fields.set("revision", String(Math.max(settings.revision, savedRevision)));
    setBusy(true);
    setError("");
    setSaved("");
    try {
      const response = await fetch("/api/v1/admin/settings", { method: "PATCH", body: fields });
      const result = await response.json();
      if (!response.ok || typeof result.revision !== "number") {
        setError(result.error ?? "সেটিংস সংরক্ষণ করা যায়নি।");
        return;
      }
      setSavedRevision(result.revision);
      setSaved(result.receivingApprovalPending
        ? "পেমেন্ট গ্রহণের তথ্য পর্যালোচনার জন্য পাঠানো হয়েছে।"
        : "সেটিংস সংরক্ষণ হয়েছে।");
      router.refresh();
    } catch {
      setError("সেটিংস সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setSaved("")} className="space-y-5">
      <fieldset key={settings.revision} disabled={busy} className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section aria-labelledby="receiving-settings" className={card}>
          <header className={heading}>
            <Wallet className="h-5 w-5 shrink-0 text-acs-emerald-800" aria-hidden="true" />
            <h2 id="receiving-settings" className={title}>পেমেন্ট গ্রহণের তথ্য</h2>
          </header>
          <div className="divide-y divide-slate-100 px-4 sm:px-6">
            <p className="py-3 text-sm text-slate-700">নতুন পেমেন্ট তথ্য চালু করতে অন্য একজন অ্যাডমিনের অনুমোদন প্রয়োজন।</p>
            <div className="space-y-3 py-4">
              <h3 className="text-lg text-acs-emerald-950">মোবাইল ব্যাংকিং</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                {mobileAccountFields.map(([field, label]) => (
                  <Input key={field} id={field} name={field} label={label} inputMode="tel" defaultValue={settings[field]} maxLength={120} />
                ))}
              </div>
            </div>
            <div className="space-y-3 py-4">
              <h3 className="text-lg text-acs-emerald-950">ব্যাংক ট্রান্সফার</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {bankAccountFields.map(([field, label]) => (
                  <Input key={field} id={field} name={field} label={label} defaultValue={settings[field]} maxLength={120} />
                ))}
              </div>
            </div>
          </div>
        </section>
        <div className="grid min-w-0 gap-4">
          <section aria-labelledby="installment-settings" className={card}>
            <header className={heading}>
              <CalendarDays className="h-5 w-5 shrink-0 text-acs-emerald-800" aria-hidden="true" />
              <h2 id="installment-settings" className={title}>কিস্তি দেওয়ার সময়</h2>
            </header>
            <div className="grid grid-cols-2 gap-3 p-4 sm:p-6">
              <Input id="installmentStartDay" name="installmentStartDay" label="মাসের শুরুর দিন" type="number" required min={1} max={31} defaultValue={settings.installmentStartDay} />
              <Input id="installmentEndDay" name="installmentEndDay" label="মাসের শেষ দিন" type="number" required min={1} max={31} defaultValue={settings.installmentEndDay} />
            </div>
          </section>
          <section aria-labelledby="qard-settings" className={card}>
            <header className={heading}>
              <HandCoins className="h-5 w-5 shrink-0 text-acs-emerald-800" aria-hidden="true" />
              <h2 id="qard-settings" className={title}>কর্জ আবেদন</h2>
            </header>
            <div className="space-y-4 p-4 sm:p-6">
              <label className="flex min-h-11 items-center gap-2.5 rounded-lg bg-acs-emerald-50 px-3 text-acs-emerald-900">
                <input type="checkbox" name="qardOpen" defaultChecked={settings.qardOpen} className="h-5 w-5 shrink-0 accent-acs-emerald-800" /> ঋণের আবেদন চালু রাখুন
              </label>
              <Input id="qardRepaymentMonths" name="qardRepaymentMonths" label="ফেরতের সময় (মাস)" helperText="কমা দিয়ে আলাদা করুন। যেমন ১, ৬ ও ১২ মাসের জন্য 1,6,12 লিখুন।"
                defaultValue={settings.qardRepaymentMonths} maxLength={120} />
              {([["qardReasons", "ঋণের কারণ"], ["qardOfficeDocuments", "অফিসে জমা দেওয়ার কাগজপত্র"]] as const).map(([field, label]) => (
                <label key={field} className="block text-sm font-semibold text-slate-800">
                  {label}
                  <textarea name={field} rows={3} maxLength={2000} defaultValue={settings[field].split("|").join("\n")}
                    aria-describedby={`${field}-hint`} className="mt-1 block w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-base font-normal focus-visible:outline-acs-emerald-800" />
                  <span id={`${field}-hint`} className="mt-1 block text-xs font-normal text-slate-600">প্রতিটি আলাদা লাইনে লিখুন।</span>
                </label>
              ))}
            </div>
          </section>
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <div className="min-w-0">
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          {saved && <p role="status" className="text-sm text-acs-emerald-800">{saved}</p>}
        </div>
        <Button type="submit" isLoading={busy} className="ml-auto w-full gap-2 sm:w-auto"><Save className="h-4 w-4" aria-hidden="true" /> সেটিংস সংরক্ষণ করুন</Button>
      </div>
    </form>
  );
}
