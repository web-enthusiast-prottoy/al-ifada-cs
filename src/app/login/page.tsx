"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  Phone,
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeOff,
  HelpCircle,
  X,
  CheckCircle2,
  AlertCircle,
  FileCheck2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type MfaPhase = "otp" | "enrollment" | "setup";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [mfaPhase, setMfaPhase] = useState<MfaPhase | null>(null);
  const [enrollmentCode, setEnrollmentCode] = useState("");
  const [totpSecret, setTotpSecret] = useState("");
  const [otp, setOtp] = useState("");
  const helpModalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPasswordChanged(new URLSearchParams(window.location.search).get("passwordChanged") === "1");
      const savedPhone = localStorage.getItem("acs_saved_phone");
      if (savedPhone) {
        setPhone(savedPhone);
        setRememberMe(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!showHelpModal) return;
    const previous = document.activeElement as HTMLElement | null;
    const buttons = Array.from(helpModalRef.current?.querySelectorAll<HTMLElement>("button, a[href]") ?? []);
    buttons[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowHelpModal(false);
      if (event.key !== "Tab" || buttons.length === 0) return;
      if (event.shiftKey && document.activeElement === buttons[0]) {
        event.preventDefault();
        buttons[buttons.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === buttons[buttons.length - 1]) {
        event.preventDefault();
        buttons[0].focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [showHelpModal]);

  function resetMfa() {
    setMfaPhase(null);
    setEnrollmentCode("");
    setTotpSecret("");
    setOtp("");
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      setError("আপনার মোবাইল নম্বর দিন।");
      return;
    }

    if (!password) {
      setError("আপনার পাসওয়ার্ড দিন।");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone, password, enrollmentCode, otp }),
      });

      const data = await res.json().catch(() => null);
      if (res.status === 428) {
        if (data?.code === "MFA_REQUIRED") {
          setMfaPhase("otp");
          setOtp("");
          return;
        }
        if (data?.code === "MFA_ENROLLMENT_REQUIRED" || data?.code === "MFA_ENROLLMENT_INVALID") {
          setMfaPhase("enrollment");
          setTotpSecret("");
          setOtp("");
          if (data.code === "MFA_ENROLLMENT_INVALID") setError(data.error);
          return;
        }
        if (data?.code === "MFA_SETUP_CODE" && typeof data.secret === "string") {
          setMfaPhase("setup");
          setTotpSecret(data.secret);
          setOtp("");
          return;
        }
      }

      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "লগইন করা যায়নি। আবার চেষ্টা করুন।");
      }

      // Handle remember me
      if (rememberMe) {
        localStorage.setItem("acs_saved_phone", cleanPhone);
      } else {
        localStorage.removeItem("acs_saved_phone");
      }

      // Route based on role
      if (data.user?.role === "ADMIN" || data.user?.role === "MANAGER") {
        router.replace("/admin");
      } else {
        router.replace("/member");
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("সার্ভারের সাথে সংযোগ করা যাচ্ছে না। একটু পর আবার চেষ্টা করুন।");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-acs-paper flex flex-col lg:grid lg:grid-cols-12 text-slate-800">
      {/* Left Institutional & Shariah Credibility Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 bg-acs-emerald-950 text-white flex-col justify-between p-12 relative border-r border-acs-emerald-900">
        <div>
          {/* Back to Home Link */}
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-emerald-200/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>মূল পাতায় ফিরে যান</span>
          </Link>

          {/* Emblem & Title */}
          <div className="mt-12">
            <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-acs-gold-500 shadow-md mb-5 bg-white">
              <Image
                src="/brand/acs_logo.jpg"
                alt="ACS Emblem"
                fill
                sizes="80px"
                className="object-cover"
                priority
              />
            </div>

            <p className="font-heading text-3xl font-normal text-white tracking-tight leading-snug">
              আল - ইফাদা কো-অপারেটিভ সেভিংস
            </p>
            <p className="text-sm font-medium text-acs-gold-400 mt-1">
              সঞ্চয়, সহযোগিতা ও সমৃদ্ধি
            </p>
            <p className="text-xs text-emerald-200/70 mt-3 italic border-l-2 border-acs-gold-500 pl-3">
              &quot;সঞ্চয় আজ সমৃদ্ধ আগামীর জন্য&quot;
            </p>
          </div>

          {/* Institutional Trust Pillars */}
          <div className="mt-12 space-y-4">
            <div className="flex items-start gap-3 bg-acs-emerald-900/60 p-4 rounded-xl border border-emerald-800/60">
              <ShieldCheck className="w-5 h-5 text-acs-gold-400 flex-shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-white">১০০% সুদমুক্ত ও শরীয়াহসম্মত</h2>
                <p className="text-xs text-emerald-100/75 mt-0.5 leading-relaxed">
                  মুদারাবা ও মুশারাকা নীতিতে পরিচালিত ব্যবসায়িক মুনাফা বণ্টন এবং আমানতের পূর্ণ নিশ্চয়তা।
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-acs-emerald-900/60 p-4 rounded-xl border border-emerald-800/60">
              <FileCheck2 className="w-5 h-5 text-acs-gold-400 flex-shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-white">ডিজিটাল পাসবই ও তাৎক্ষণিক রসিদ</h2>
                <p className="text-xs text-emerald-100/75 mt-0.5 leading-relaxed">
                  অনুমোদিত প্রতিটি কিস্তি ও বর্তমান ব্যালেন্স সরাসরি আপনার পাসবইয়ে দেখতে পাবেন।
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-acs-emerald-900/60 p-4 rounded-xl border border-emerald-800/60">
              <CheckCircle2 className="w-5 h-5 text-acs-gold-400 flex-shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-white">সহজ ও নিয়মিত কিস্তি জমা</h2>
                <p className="text-xs text-emerald-100/75 mt-0.5 leading-relaxed">
                  প্রতি মাসের ১ থেকে ১০ তারিখের মধ্যে ঘরে বসেই যেকোনো সময় কিস্তির টাকা জমা দিন।
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Institutional Info */}
        <div className="pt-8 border-t border-emerald-900/80 text-xs text-emerald-300/60">
          <p>© ২০২৬ আল-ইফাদা কো-অপারেটিভ সেভিংস (এসিএস)। সর্বস্বত্ব সংরক্ষিত।</p>
        </div>
      </div>

      {/* Right Column: Authentication Card */}
      <div className="flex-1 lg:col-span-7 flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-16 max-w-2xl mx-auto w-full">
        {/* Mobile Header (Back Button + Emblem) */}
        <div className="lg:hidden mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-acs-emerald-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>মূল পাতায় ফিরে যান</span>
          </Link>

          <div className="relative w-10 h-10 rounded-full overflow-hidden border border-acs-gold-500 shadow-sm bg-white">
            <Image
              src="/brand/acs_logo.jpg"
              alt="ACS Emblem"
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
        </div>

        {/* Main Solid Form Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10">
          {/* Card Header */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-normal text-slate-900 tracking-tight">
              অ্যাকাউন্টে লগইন করুন
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              আপনার নিবন্ধিত মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে ড্যাশবোর্ডে প্রবেশ করুন
            </p>
          </div>

          {/* Error Message */}
          {passwordChanged && (
            <p role="status" className="mb-4 rounded-lg bg-acs-emerald-50 p-3 text-sm text-acs-emerald-900">
              পাসওয়ার্ড পরিবর্তন হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।
            </p>
          )}
          {error && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-800 flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              id="login-phone"
              label="মোবাইল নম্বর"
              type="tel"
              autoComplete="tel"
              placeholder="যেমন: 01811111111"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); resetMfa(); }}
              leftIcon={<Phone className="w-4 h-4" />}
              required
            />

            <Input
              id="login-password"
              label="পাসওয়ার্ড"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="পাসওয়ার্ড লিখুন"
              value={password}
              onChange={(e) => { setPassword(e.target.value); resetMfa(); }}
              leftIcon={<Lock className="w-4 h-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-600 hover:text-acs-emerald-800 focus-visible:outline-2 transition-colors motion-reduce:transition-none"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              className="pr-16"
              required
            />

            {(mfaPhase === "enrollment" || mfaPhase === "setup") && (
              <Input id="login-enrollment" label="অফিসের সেটআপ কোড" type="password"
                autoComplete="off" value={enrollmentCode} maxLength={60} required
                onChange={(event) => {
                  setEnrollmentCode(event.target.value);
                  setMfaPhase("enrollment");
                  setTotpSecret("");
                  setOtp("");
                }} />
            )}
            {mfaPhase === "setup" && (
              <Input id="login-totp-key" label="অথেন্টিকেটর অ্যাপের চাবি" value={totpSecret} readOnly
                dir="ltr" helperText="অথেন্টিকেটর অ্যাপে সময়ভিত্তিক অ্যাকাউন্ট তৈরি করে এই চাবিটি যোগ করুন। চাবিটি অন্য কারও সঙ্গে শেয়ার করবেন না।" />
            )}
            {(mfaPhase === "otp" || mfaPhase === "setup") && (
              <Input id="login-otp" label="অথেন্টিকেটরের ছয় অঙ্কের কোড" value={otp}
                onChange={(event) => setOtp(event.target.value)} inputMode="numeric"
                autoComplete="one-time-code" maxLength={6} required />
            )}

            {/* Remember Me & Help Trigger */}
            <div className="flex items-center justify-between text-sm">
              <label className="flex min-h-11 items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-acs-emerald-800 focus:ring-acs-gold-500"
                />
                <span className="text-slate-600 text-sm">নম্বর মনে রাখুন</span>
              </label>

              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="min-h-11 font-medium text-acs-emerald-800 hover:underline text-sm"
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </button>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full shadow-sm mt-2"
              isLoading={isLoading}
            >
              {mfaPhase === "enrollment" ? "সেটআপ চালু করুন" : "লগইন করুন"}
            </Button>
          </form>
        </div>

        {/* Footer Link to Registration */}
        <div className="text-center text-sm text-slate-600 mt-6">
          এখনও সমবায়ের সদস্য হননি?{" "}
          <Link href="/apply" className="font-semibold text-acs-emerald-800 hover:underline">
            নতুন সদস্য হওয়ার আবেদন করুন
          </Link>
        </div>
      </div>

      {/* Password Assistance Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            ref={helpModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl relative"
          >
            <button
              type="button"
              onClick={() => setShowHelpModal(false)}
              className="absolute top-3 right-3 flex min-h-11 min-w-11 items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
              aria-label="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-acs-emerald-800 flex items-center justify-center">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 id="help-title" className="text-lg font-semibold text-slate-900">
                  পাসওয়ার্ড ভুলে গেছেন?
                </h3>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-700">
              সদস্যের পাসওয়ার্ড পরিবর্তনের জন্য নিবন্ধিত মোবাইল নম্বর ও সদস্য নম্বর নিয়ে সমিতির কার্যালয়ে যোগাযোগ করুন। কার্যালয়ের দেওয়া একবার ব্যবহারযোগ্য কোডটি নিচের পাতায় দিন।
            </p>

            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
              <Link href="/login/reset" className="inline-flex min-h-11 items-center rounded-lg bg-acs-emerald-800 px-4 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2">
                অফিসের কোড দিন
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
