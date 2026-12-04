"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { toBengaliNumerals } from "@/lib/utils";
import { MemberFormSkeleton } from "./member-skeleton";
import type { QardOptions } from "@/lib/qard";

interface SubmittedApplication {
  id: string;
  amountPoisha: number;
  submittedAt: string;
  status?: string;
  decidedAt?: string | null;
  decisionReason?: string | null;
}

export type QardData = { options: QardOptions; latestApplication: SubmittedApplication | null };

const steps = ["ঋণের তথ্য", "জামিনদার", "আবেদন দেখে নিন"];
const headings = ["ঋণের তথ্য দিন", "জামিনদারের তথ্য দিন", "আবেদনের তথ্য ঠিক আছে?"];
const fieldClass = "mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900";
const emptyForm = { amount: "", repaymentMonths: "", reason: "", note: "", guarantorName: "", guarantorPhone: "" };
const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat("bn-BD", { dateStyle: "long", timeZone: "Asia/Dhaka" });

function banglaDigitsToAscii(value: string) {
  return value.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
}

function taka(amount: number) {
  return `৳${amountFormat.format(amount)}`;
}

export function QardApplication({
  name, memberId, limit, isEligible, initial,
}: { name: string; memberId: string; limit: number; isEligible: boolean; initial?: QardData }) {
  const [options, setOptions] = useState<QardOptions | null>(initial?.options ?? null);
  const [loading, setLoading] = useState(initial === undefined);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [latest, setLatest] = useState<SubmittedApplication | null>(initial?.latestApplication ?? null);
  const [step, setStep] = useState<number | null>(null);
  const [fields, setFields] = useState(emptyForm);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submissionId = useRef<string | null>(null);
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const confirmation = useRef<HTMLParagraphElement>(null);
  const confirmedNow = useRef(false);

  useEffect(() => {
    if (initial && reload === 0) return;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setLoadError(false);
      try {
        const response = await fetch("/api/v1/member/qard", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json() as QardData;
        if (!controller.signal.aborted) {
          setOptions(data.options);
          setLatest(data.latestApplication);
        }
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [initial, reload]);

  useEffect(() => {
    if (step !== null) heading.current?.focus();
    else if (confirmedNow.current) {
      confirmation.current?.focus();
      confirmedNow.current = false;
    }
  }, [step]);

  function update(field: keyof typeof emptyForm, value: string) {
    setFields((previous) => ({ ...previous, [field]: value }));
  }

  async function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === null || !options?.open || !isEligible || submitting.current) return;
    setError("");
    const rawAmount = banglaDigitsToAscii(fields.amount.trim());
    const amountPoisha = Math.round(Number(rawAmount) * 100);
    if (step === 0) {
      if (!/^\d+(?:\.\d{1,2})?$/.test(rawAmount) || amountPoisha <= 0 || amountPoisha > Math.round(limit * 100)) {
        setError("সম্ভাব্য ঋণসীমার মধ্যে সঠিক পরিমাণ লিখুন।");
        return;
      }
      if (!fields.note.trim()) {
        setError("ঋণের কারণ সম্পর্কে সংক্ষেপে লিখুন।");
        return;
      }
    }
    const guarantorPhone = banglaDigitsToAscii(fields.guarantorPhone.trim());
    if (step === 1 && (!fields.guarantorName.trim() || !/^01[3-9][0-9]{8}$/.test(guarantorPhone))) {
      setError("জামিনদারের নাম ও সঠিক ১১ সংখ্যার মোবাইল নম্বর লিখুন।");
      return;
    }
    if (step < 2) {
      setStep(step + 1);
      return;
    }

    submitting.current = true;
    setBusy(true);
    try {
      submissionId.current ??= crypto.randomUUID();
      const response = await fetch("/api/v1/member/qard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: submissionId.current, amountPoisha, repaymentMonths: Number(fields.repaymentMonths),
          reason: fields.reason, note: fields.note, guarantorName: fields.guarantorName, guarantorPhone,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.application) throw new Error(data.error || "আবেদন পাঠানো যায়নি।");
      setLatest(data.application);
      setFields(emptyForm);
      submissionId.current = null;
      confirmedNow.current = true;
      setStep(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "আবেদন পাঠানো যায়নি। আবার চেষ্টা করুন।");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (loading) return <div className="mt-4"><MemberFormSkeleton label="আবেদনের তথ্য লোড হচ্ছে" /></div>;
  if (loadError) return (
    <div role="alert" className="mt-4 text-sm text-red-800">
      <p>আবেদনের তথ্য লোড করা যায়নি।</p>
      <Button type="button" variant="outline" className="mt-2" onClick={() => setReload((value) => value + 1)}>আবার চেষ্টা করুন</Button>
    </div>
  );
  return (
    <div className="mt-6 border-t border-slate-200 pt-5">
      {step === null ? (
        <>
          {latest && (
            <div className="member-motion-enter mb-4 rounded-lg bg-acs-emerald-50 p-4">
              <p ref={confirmation} tabIndex={-1} role="status" className="flex items-center gap-2 font-semibold text-acs-emerald-950">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {latest.status === "APPROVED" ? "আবেদন অনুমোদিত" : latest.status === "REJECTED" ? "আবেদন অনুমোদিত হয়নি" : "আবেদন পর্যালোচনায় আছে"}
              </p>
              <p className="mt-1 text-sm text-slate-700">
                ৳{amountFormat.format(latest.amountPoisha / 100)} টাকার আবেদন জমা হয়েছে {dateFormat.format(new Date(latest.submittedAt))}।
              </p>
              {latest.decisionReason && <p className="mt-1 text-sm text-slate-700">{latest.decisionReason}</p>}
            </div>
          )}
          {!options?.open ? (
            <p className="text-sm text-slate-700">এখন আবেদন নেওয়া হচ্ছে না।</p>
          ) : isEligible && limit > 0 ? (
            <Button type="button" onClick={() => setStep(0)}>{latest ? "নতুন আবেদন করুন" : "আবেদন করুন"}</Button>
          ) : (
            <p className="text-sm text-slate-700">
              {isEligible ? "বর্তমান সঞ্চয়ের ভিত্তিতে এখন ঋণের আবেদন করা যাচ্ছে না।" : "সদস্যতার মেয়াদ ১২ মাস পূর্ণ হলে আবেদন করা যাবে।"}
            </p>
          )}
        </>
      ) : options?.open && (
        <form key={step} onSubmit={next} className="member-motion-enter space-y-4" aria-labelledby="qard-step-heading">
          <ol aria-label="আবেদনের ধাপ" className="grid grid-cols-3 gap-2">
            {steps.map((label, index) => (
              <li
                key={label}
                aria-current={index === step ? "step" : undefined}
                className={`rounded-t-sm border-t-4 pt-2 text-xs leading-snug ${index <= step ? "border-acs-emerald-800" : "border-slate-200"} ${index === step ? "font-semibold text-acs-emerald-800" : "text-slate-600"}`}
              >
                {label}
              </li>
            ))}
          </ol>
          <h3 ref={heading} tabIndex={-1} id="qard-step-heading" className="text-xl text-acs-emerald-950">{headings[step]}</h3>

          {step === 0 && (
            <div className="space-y-4">
              <p className="flex flex-wrap justify-between gap-2 rounded-lg bg-acs-emerald-50 px-3 py-2.5">
                <span>সম্ভাব্য ঋণসীমা</span><strong className="text-acs-emerald-800">{taka(limit)}</strong>
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="ঋণের পরিমাণ (৳)" inputMode="decimal" value={fields.amount}
                  onChange={(event) => update("amount", event.target.value)} maxLength={12} required />
                <div>
                  <label htmlFor="qard-repayment" className="block text-sm font-semibold text-slate-800">ফেরতের সময়</label>
                  <select id="qard-repayment" className={fieldClass} value={fields.repaymentMonths} required onChange={(event) => update("repaymentMonths", event.target.value)}>
                    <option value="" disabled>সময় বেছে নিন</option>
                    {options.repaymentMonths.map((months) => <option key={months} value={months}>{toBengaliNumerals(months)} মাস</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="qard-reason" className="block text-sm font-semibold text-slate-800">ঋণের কারণ</label>
                <select id="qard-reason" className={fieldClass} value={fields.reason} required onChange={(event) => update("reason", event.target.value)}>
                  <option value="" disabled>কারণ বেছে নিন</option>
                  {options.reasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
                </select>
              </div>
              <label className="block font-medium">
                কারণ সম্পর্কে সংক্ষেপে লিখুন
                <textarea className={fieldClass} rows={3} value={fields.note} required maxLength={500}
                  onChange={(event) => update("note", event.target.value)} placeholder="কী কারণে টাকা প্রয়োজন, তা লিখুন" />
              </label>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <Input label="জামিনদারের নাম" value={fields.guarantorName} maxLength={100} required
                onChange={(event) => update("guarantorName", event.target.value)} />
              <Input label="জামিনদারের মোবাইল নম্বর" type="tel" value={fields.guarantorPhone} maxLength={11} required
                onChange={(event) => update("guarantorPhone", event.target.value)} />
              <aside className="rounded-lg bg-acs-emerald-50 p-4 text-sm text-slate-700">
                <h4 className="mb-2 text-base text-acs-emerald-950">কাগজপত্র অফিসে জমা দিন</h4>
                <p>প্রয়োজনীয় কাগজপত্র নিয়ে সমিতির অফিসে আসুন।</p>
                {options.officeDocuments.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {options.officeDocuments.map((document) => <li key={document}>{document}</li>)}
                  </ul>
                )}
              </aside>
            </div>
          )}

          {step === 2 && (
            <dl className="divide-y divide-slate-100 border-y border-slate-200 text-sm">
              {[
                ["ঋণের পরিমাণ", taka(Number(banglaDigitsToAscii(fields.amount)))],
                ["সদস্য", `${name} / ${memberId}`],
                ["ঋণের কারণ", fields.reason],
                ["সংক্ষিপ্ত বিবরণ", fields.note],
                ["ফেরতের সময়", `${toBengaliNumerals(fields.repaymentMonths)} মাস`],
                ["জামিনদার", fields.guarantorName],
                ["জামিনদারের মোবাইল", fields.guarantorPhone],
              ].map(([label, value]) => (
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-2 py-3" key={label}>
                  <dt className="text-slate-600">{label}</dt>
                  <dd className="whitespace-pre-wrap break-words text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          {step === 2 && <p className="text-sm text-slate-600">আবেদন পাঠানোর পর সমিতি যাচাই করবে।</p>}
          <div className="flex flex-wrap gap-2">
            {step > 0 && (
              <Button type="button" variant="outline" disabled={busy} className="gap-2 px-3"
                onClick={() => { setError(""); setStep(step - 1); }}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> আগের ধাপ
              </Button>
            )}
            <Button type="submit" isLoading={busy} className="flex-1 gap-2 px-3">
              {step === 2 ? "আবেদন পাঠান" : <>পরের ধাপ <ArrowRight className="h-4 w-4" aria-hidden="true" /></>}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
