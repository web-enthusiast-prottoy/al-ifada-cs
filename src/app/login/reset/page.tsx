"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const code = String(form.get("code") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (password !== form.get("confirmation")) {
      setError("নতুন পাসওয়ার্ড দুটি একই হতে হবে।");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/auth/password-reset", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        setError(result?.error ?? "পাসওয়ার্ড পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।");
        return;
      }
      router.replace("/login?passwordChanged=1");
    } catch {
      setError("সার্ভারের সাথে সংযোগ করা যাচ্ছে না। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center gap-4 px-4 py-8 sm:px-6">
      <Link href="/login" className="inline-flex min-h-11 w-fit items-center text-sm text-acs-emerald-800 focus-visible:outline-2">লগইনে ফিরুন</Link>
      <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-8">
        <h1 className="text-2xl text-acs-emerald-950">নতুন পাসওয়ার্ড</h1>
        <p className="text-sm leading-relaxed text-slate-700">
          কার্যালয়ের দেওয়া একবার ব্যবহারযোগ্য কোডটি লিখুন। কোড না থাকলে সদস্য নম্বর ও নিবন্ধিত মোবাইল নম্বর নিয়ে সমিতির কার্যালয়ে যোগাযোগ করুন।
        </p>
        <form onSubmit={reset} className="space-y-4">
          <Input name="code" label="অফিসের কোড" autoComplete="off" spellCheck={false} type="password" minLength={43} maxLength={60} required />
          <Input name="password" label="নতুন পাসওয়ার্ড" autoComplete="new-password" type="password" minLength={8} required />
          <Input name="confirmation" label="নতুন পাসওয়ার্ড আবার লিখুন" autoComplete="new-password" type="password" minLength={8} required />
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          <Button type="submit" isLoading={busy} className="w-full">পাসওয়ার্ড পরিবর্তন করুন</Button>
        </form>
      </div>
    </main>
  );
}
