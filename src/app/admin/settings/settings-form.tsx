"use client";

import { useState, type FormEvent } from "react";
import type { PortalSettings } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const receivingFields = [
  ["bkashNumber", "বিকাশ নম্বর"],
  ["nagadNumber", "নগদ নম্বর"],
  ["rocketNumber", "রকেট নম্বর"],
  ["bankName", "ব্যাংকের নাম"],
  ["bankAccountName", "ব্যাংক অ্যাকাউন্টের নাম"],
  ["bankAccountNumber", "ব্যাংক অ্যাকাউন্ট নম্বর"],
  ["bankBranch", "ব্যাংকের শাখা"],
  ["bankRoutingNumber", "রাউটিং নম্বর"],
] as const;

export function SettingsForm({ settings }: { settings: PortalSettings }) {
  const [revision, setRevision] = useState(settings.revision);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    fields.set("revision", String(revision));
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/v1/admin/settings", { method: "PATCH", body: fields });
      const result = await response.json();
      if (!response.ok || typeof result.revision !== "number") {
        setError(result.error ?? "সেটিংস সংরক্ষণ করা যায়নি।");
        return;
      }
      setRevision(result.revision);
      setSaved(true);
    } catch {
      setError("সেটিংস সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setSaved(false)} className="space-y-5">
      <fieldset disabled={busy} aria-labelledby="receiving-settings" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 id="receiving-settings" className="mb-4 text-xl text-acs-emerald-950">পেমেন্ট গ্রহণের তথ্য</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {receivingFields.map(([field, label]) => (
            <Input key={field} id={field} name={field} label={label} defaultValue={settings[field]} maxLength={120} />
          ))}
        </div>
      </fieldset>
      <fieldset disabled={busy} aria-labelledby="installment-settings" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 id="installment-settings" className="mb-4 text-xl text-acs-emerald-950">কিস্তি দেওয়ার সময়</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input id="installmentStartDay" name="installmentStartDay" label="মাসের শুরুর দিন" type="number" required min={1} max={31} defaultValue={settings.installmentStartDay} />
          <Input id="installmentEndDay" name="installmentEndDay" label="মাসের শেষ দিন" type="number" required min={1} max={31} defaultValue={settings.installmentEndDay} />
        </div>
      </fieldset>
      <fieldset disabled={busy} aria-labelledby="qard-settings" className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 id="qard-settings" className="text-xl text-acs-emerald-950">সুদমুক্ত ঋণের আবেদন</h2>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" name="qardOpen" defaultChecked={settings.qardOpen} className="h-5 w-5 accent-acs-emerald-800" /> ঋণের আবেদন চালু রাখুন
        </label>
        <Input id="qardRepaymentMonths" name="qardRepaymentMonths" label="ফেরতের সময় (মাস)" helperText="কমা দিয়ে আলাদা করুন। যেমন ১, ৬ ও ১২ মাসের জন্য 1,6,12 লিখুন।"
          defaultValue={settings.qardRepaymentMonths} maxLength={120} />
        <div className="grid gap-4 sm:grid-cols-2">
          {([["qardReasons", "ঋণের কারণ"], ["qardOfficeDocuments", "অফিসে জমা দেওয়ার কাগজপত্র"]] as const).map(([field, label]) => (
            <label key={field} className="text-sm font-semibold text-slate-800">
              {label}
              <textarea name={field} rows={4} maxLength={2000} defaultValue={settings[field].split("|").join("\n")}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-base font-normal focus-visible:outline-acs-emerald-800" />
              <span className="mt-1 block text-xs font-normal text-slate-600">প্রতিটি আলাদা লাইনে লিখুন।</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      {saved && <p role="status" className="text-sm text-acs-emerald-800">সেটিংস সংরক্ষণ হয়েছে।</p>}
      <Button type="submit" isLoading={busy} className="w-full sm:w-auto">সেটিংস সংরক্ষণ করুন</Button>
    </form>
  );
}
