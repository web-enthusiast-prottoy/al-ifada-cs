"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck, UserPlus, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatBDT, toBengaliNumerals } from "@/lib/utils";

export default function ApplyPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    gender: "male",
    proxyName: "",
    fundType: "INVESTMENT",
    activeShares: 1,
    agreeTerms: false,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const monthlyAmount = formData.activeShares * 1000;
  const passbookFee = formData.activeShares * 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.agreeTerms) {
      setError("আল-ইফাদার সমবায় নীতিমালা ও শর্তাবলীর সাথে সম্মতি প্রদান করুন।");
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "আবেদন জমাদানে ত্রুটি হয়েছে।");
      }

      setSubmittedId(data.memberId);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("আবেদন জমা দিতে সমস্যা হয়েছে।");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-acs-paper py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Back Link */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-acs-emerald-800 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>মূল ওয়েবসাইটে ফিরে যান</span>
        </Link>

        {submittedId ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center">
            <div className="w-16 h-16 bg-emerald-100 text-acs-emerald-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">আবেদন সফলভাবে গৃহীত হয়েছে!</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              আপনার সদস্য আবেদনটি পর্যালোচনার জন্য জমা হয়েছে। পরিচালনা পর্ষদের যাচাই শেষে আপনার অ্যাকাউন্ট ও পাস-বই সক্রিয় করা হবে।
            </p>

            <div className="bg-acs-emerald-50 p-4 rounded-xl border border-acs-emerald-200 inline-block mb-6 text-left">
              <span className="text-xs text-slate-500 uppercase block font-medium">আপনার প্রাথমিক সদস্য আইডি</span>
              <div className="text-2xl font-extrabold text-acs-emerald-950 mt-0.5">{submittedId}</div>
            </div>

            <div className="flex justify-center gap-3">
              <Link href="/login">
                <Button variant="primary">লগইন পেজে যান</Button>
              </Link>
              <Link href="/">
                <Button variant="outline">হোমপেজে ফিরে যান</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white p-6 sm:p-10 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
              <div className="relative w-12 h-12 rounded-full overflow-hidden border border-acs-gold-500 flex-shrink-0">
                <Image src="/brand/acs_logo.jpg" alt="ACS Logo" fill sizes="48px" className="object-cover" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-normal text-acs-slate-900">সদস্য হওয়ার আবেদন ফর্ম</h1>
                <p className="text-xs text-slate-500">আল - ইফাদা কো-অপারেটিভ সেভিংস (এসিএস)</p>
              </div>
            </div>

            {error && (
              <div className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-sm font-normal text-acs-emerald-800 uppercase tracking-wider flex items-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  <span>ব্যক্তিগত তথ্য</span>
                </h3>

                <Input
                  label="পূর্ণ নাম (বাংলা বা ইংরেজি)"
                  placeholder="যেমন: মুহাম্মাদ আব্দুল্লাহ"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="সক্রিয় মোবাইল নম্বর"
                    placeholder="০১৮XXXXXXXX"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />

                  <Input
                    label="ইমেইল (ঐচ্ছিক)"
                    type="email"
                    placeholder="example@mail.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <Input
                  label="অ্যাকাউন্ট পাসওয়ার্ড"
                  type="password"
                  placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />

                {/* Gender & Proxy */}
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">লিঙ্গ</label>
                  <div className="grid grid-cols-2 gap-3">
                    <label
                      className={`p-3 rounded-lg border text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        formData.gender === "male"
                          ? "border-acs-emerald-800 bg-acs-emerald-50 text-acs-emerald-900 font-bold"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="gender"
                        value="male"
                        checked={formData.gender === "male"}
                        onChange={() => setFormData({ ...formData, gender: "male" })}
                        className="sr-only"
                      />
                      <span>পুরুষ সদস্য (সরাসরি)</span>
                    </label>

                    <label
                      className={`p-3 rounded-lg border text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        formData.gender === "female"
                          ? "border-acs-emerald-800 bg-acs-emerald-50 text-acs-emerald-900 font-bold"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="gender"
                        value="female"
                        checked={formData.gender === "female"}
                        onChange={() => setFormData({ ...formData, gender: "female" })}
                        className="sr-only"
                      />
                      <span>মহিলা সদস্য (অভিভাবক মারফত)</span>
                    </label>
                  </div>
                </div>

                {formData.gender === "female" && (
                  <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-800">
                    <p className="font-semibold mb-1">নীতিমালা দ্রষ্টব্য:</p>
                    <p>
                      মহিলা সদস্য অন্য কোন পরিচিত বা দায়িত্বশীল পুরুষ সদস্যদের মাধ্যমে তার সদস্য পদ অর্জন করবেন।
                    </p>
                  </div>
                )}
              </div>

              {/* Fund Selection & Shares */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h3 className="text-sm font-normal text-acs-emerald-800 uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>তহবিল ও শেয়ার নির্ধারণ</span>
                </h3>

                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">তহবিলের ধরন নির্বাচন</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      className={`p-3.5 rounded-xl border text-sm flex flex-col gap-1 cursor-pointer transition-all ${
                        formData.fundType === "INVESTMENT"
                          ? "border-acs-gold-600 bg-acs-gold-50/60 text-slate-900"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-acs-emerald-950">ACS Investment Fund</span>
                        <input
                          type="radio"
                          name="fundType"
                          value="INVESTMENT"
                          checked={formData.fundType === "INVESTMENT"}
                          onChange={() => setFormData({ ...formData, fundType: "INVESTMENT" })}
                          className="accent-acs-gold-600"
                        />
                      </div>
                      <span className="text-xs text-slate-500">
                        ব্যবসায়িক লাভ-লোকসানের অংশীদার (৬০% লভ্যাংশ বণ্টন)
                      </span>
                    </label>

                    <label
                      className={`p-3.5 rounded-xl border text-sm flex flex-col gap-1 cursor-pointer transition-all ${
                        formData.fundType === "SAVINGS"
                          ? "border-acs-emerald-800 bg-acs-emerald-50 text-slate-900"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-acs-emerald-950">ACS Savings Fund</span>
                        <input
                          type="radio"
                          name="fundType"
                          value="SAVINGS"
                          checked={formData.fundType === "SAVINGS"}
                          onChange={() => setFormData({ ...formData, fundType: "SAVINGS" })}
                          className="accent-acs-emerald-800"
                        />
                      </div>
                      <span className="text-xs text-slate-500">মূলধন নিরাপদ সংরক্ষণ (০% মুনাফা বা লভ্যাংশ)</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label htmlFor="active-shares-input" className="text-sm font-semibold text-slate-700 block mb-1.5">
                    শেয়ার সংখ্যা (১টি শেয়ার = ৳১,০০০/মাসিক কিস্তি)
                  </label>
                  <select
                    id="active-shares-input"
                    value={formData.activeShares}
                    onChange={(e) => setFormData({ ...formData, activeShares: parseInt(e.target.value, 10) })}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-acs-gold-500 min-h-[44px]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20].map((num) => (
                      <option key={num} value={num}>
                        {toBengaliNumerals(num)} টি শেয়ার — মাসিক কিস্তি {formatBDT(num * 1000)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Financial Commitment Summary */}
                <div className="bg-acs-paper p-4 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1.5">
                  <div className="flex justify-between">
                    <span>মাসিক নির্ধারিত কিস্তি (১-১০ তারিখের মধ্যে প্রদেয়):</span>
                    <strong className="text-acs-emerald-950 font-bold">{formatBDT(monthlyAmount)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>এককালীন পাস-বই ইস্যু ফি (১০০ টাকা/শেয়ার):</span>
                    <strong className="text-acs-gold-800 font-bold">{formatBDT(passbookFee)}</strong>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200 text-slate-500 text-sm">
                    <span>বাৎসরিক মোট সঞ্চয় মূলধন:</span>
                    <span className="font-semibold">{formatBDT(formData.activeShares * 12000)}</span>
                  </div>
                </div>
              </div>

              {/* Agreement */}
              <div className="pt-2">
                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.agreeTerms}
                    onChange={(e) => setFormData({ ...formData, agreeTerms: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 accent-acs-emerald-800 h-4 w-4"
                  />
                  <span>
                    আমি আল-ইফাদা কো-অপারেটিভ সেভিংসের মূলনীতি, কিস্তি জমার সময়সীমা (প্রতি মাসের ১-১০ তারিখ) এবং
                    শরীয়াহভিত্তিক সকল নিয়মনীতি সজ্ঞানে মেনে নিয়ে সদস্য হওয়ার আবেদন করছি।
                  </span>
                </label>
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full font-bold" isLoading={isLoading}>
                আবেদন পত্র জমা দিন
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
