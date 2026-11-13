"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Phone, ArrowLeft, ShieldCheck, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "লগইন ব্যর্থ হয়েছে।");
      }

      // Store mobile token in localStorage as well for client reference
      if (data.token) {
        localStorage.setItem("acs_token", data.token);
      }

      // Route based on role
      if (data.user?.role === "ADMIN" || data.user?.role === "MANAGER") {
        router.push("/admin");
      } else {
        router.push("/member");
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("একটি অপ্রত্যাশিত ত্রুটি ঘটেছে।");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemo = (demoPhone: string, demoPass: string) => {
    setPhone(demoPhone);
    setPassword(demoPass);
  };

  return (
    <div className="min-h-screen bg-acs-paper flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4">
        {/* Back Link */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-acs-emerald-800 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>মূল ওয়েবসাইটে ফিরে যান</span>
        </Link>

        {/* Logo and Header */}
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto rounded-full overflow-hidden border-2 border-acs-gold-500 shadow-md mb-3">
            <Image
              src="/brand/acs_logo.jpg"
              alt="ACS লোগো"
              fill
              sizes="80px"
              className="object-cover"
              priority
            />
          </div>
          <h1 className="text-2xl font-normal text-acs-slate-900 tracking-tight">
            আল-ইফাদা পোর্টাল লগইন
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            সদস্য ড্যাশবোর্ড ও পরিচালনা পর্ষদ অ্যাডমিন প্যানেল
          </p>
        </div>

        {/* Card Form */}
        <div className="mt-8 bg-white py-8 px-6 shadow-sm rounded-2xl border border-slate-200 sm:px-10">
          {error && (
            <div className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="মোবাইল নম্বর"
              type="text"
              placeholder="যেমন: 01811111111"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />

            <Input
              label="পাসওয়ার্ড"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button type="submit" variant="primary" size="lg" className="w-full font-bold" isLoading={isLoading}>
              লগইন করুন
            </Button>
          </form>

          {/* Quick Demo Login Credentials Bar */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3 text-center">
              এক ক্লিকে ডেমো লগইন পরীক্ষা করুন
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickDemo("01811111111", "member123")}
                className="p-2.5 rounded-lg border border-acs-emerald-700/30 bg-acs-emerald-50/50 hover:bg-acs-emerald-100/70 text-acs-emerald-900 font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <UserCheck className="w-3.5 h-3.5 text-acs-emerald-800" />
                <span>সদস্য ডেমো</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo("01700000000", "admin123")}
                className="p-2.5 rounded-lg border border-acs-gold-600/40 bg-acs-gold-50/60 hover:bg-acs-gold-100/80 text-acs-gold-800 font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-acs-gold-700" />
                <span>অ্যাডমিন ডেমো</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <p className="text-center text-xs text-slate-500 mt-6">
          এখনো সদস্য হননি?{" "}
          <Link href="/apply" className="font-semibold text-acs-emerald-800 hover:underline">
            সদস্য হওয়ার আবেদন করুন
          </Link>
        </p>
      </div>
    </div>
  );
}
