"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  User,
  Users,
  AlertCircle,
  TrendingUp,
  Coins,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatBDT, toBengaliNumerals } from "@/lib/utils";

export default function ApplyPage() {
  const router = useRouter();

  // Wizard state: 1 = Personal Info, 2 = Fund & Shares, 3 = Review & Agreement
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Form State
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    gender: "male",
    proxyName: "",
    proxyPhone: "",
    fundType: "INVESTMENT" as "INVESTMENT" | "SAVINGS",
    activeShares: 1,
    agreeTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Computed Financial Figures
  const monthlyAmount = formData.activeShares * 1000;
  const passbookFee = formData.activeShares * 100;
  const totalFirstMonth = monthlyAmount + passbookFee;
  const annualSavings = formData.activeShares * 12000;

  // Password Strength Evaluation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { label: "", score: 0 };
    let score = 0;
    if (pass.length >= 6) score += 1;
    if (pass.length >= 8) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;

    if (score <= 1) return { label: "দুর্বল", color: "bg-red-500", text: "text-red-600", score };
    if (score <= 3) return { label: "মাঝারি", color: "bg-amber-500", text: "text-amber-600", score };
    return { label: "শক্তিশালী", color: "bg-emerald-600", text: "text-emerald-700", score };
  };

  const passwordStrength = getPasswordStrength(formData.password);

  // Validate Step 1
  const handleNextStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.fullName.trim()) {
      setError("আপনার পূর্ণ নাম প্রদান করুন।");
      return;
    }

    const cleanPhone = formData.phone.trim();
    if (!cleanPhone || cleanPhone.length < 11) {
      setError("সঠিক ১১ ডিজিটের মোবাইল নম্বর প্রদান করুন (যেমন: 01811111111)।");
      return;
    }

    if (!formData.password || formData.password.length < 6) {
      setError("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
      return;
    }

    if (formData.gender === "female" && !formData.proxyName.trim()) {
      setError("মহিলা সদস্যদের ক্ষেত্রে দায়িত্বশীল পুরুষ অভিভাবক/প্রতিনিধির নাম প্রদান আবশ্যক।");
      return;
    }

    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Validate Step 2
  const handleNextStep2 = () => {
    setError(null);
    setCurrentStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Final Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.agreeTerms) {
      setError("সমবায়ের নীতিমালার সাথে একমত পোষণ করে সম্মতি বক্সে টিক দিন।");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName,
          phone: formData.phone,
          email: formData.email,
          password: formData.password,
          gender: formData.gender,
          proxyName:
            formData.gender === "female"
              ? `${formData.proxyName} (${formData.proxyPhone || "অভিভাবক"})`
              : null,
          fundType: formData.fundType,
          activeShares: formData.activeShares,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "আবেদন জমাদানে ত্রুটি হয়েছে।");
      }

      router.replace("/member");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("আবেদন জমা দিতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Stepper Share Helpers (Unlimited share count)
  const incrementShares = () => {
    setFormData((prev) => ({ ...prev, activeShares: prev.activeShares + 1 }));
  };

  const decrementShares = () => {
    if (formData.activeShares > 1) {
      setFormData((prev) => ({ ...prev, activeShares: prev.activeShares - 1 }));
    }
  };

  const setShareCount = (count: number) => {
    setFormData((prev) => ({ ...prev, activeShares: count }));
  };

  return (
    <div className="min-h-screen bg-acs-paper py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Top Back Navigation (Hidden on Print) */}
        <div className="flex items-center justify-between mb-6 print:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-acs-emerald-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>মূল ওয়েবসাইট</span>
          </Link>

          <Link
            href="/login"
            className="text-sm font-medium text-acs-emerald-800 hover:underline"
          >
            ইতিমধ্যে সদস্য? লগইন করুন
          </Link>
        </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10">
            {/* Header: Institution & Title */}
            <div className="flex items-center gap-3.5 mb-8 pb-5 border-b border-slate-100">
              <div className="relative w-12 h-12 rounded-full overflow-hidden border border-acs-gold-500 flex-shrink-0 bg-white">
                <Image
                  src="/brand/acs_logo.jpg"
                  alt="ACS Emblem"
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-normal text-slate-900 leading-tight">
                  সদস্য নিবন্ধন ফর্ম
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  আল - ইফাদা কো-অপারেটিভ সেভিংস (এসিএস)
                </p>
              </div>
            </div>

            {/* 3-Step Visual Progress Bar */}
            <div className="mb-8">
              <div className="grid grid-cols-3 gap-2">
                {/* Step 1 Indicator */}
                <div
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    currentStep === 1
                      ? "border-acs-emerald-800 bg-emerald-50/70 text-acs-emerald-950 font-bold"
                      : currentStep > 1
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold"
                      : "border-slate-200 bg-acs-paper text-slate-400"
                  }`}
                >
                  <div className="text-xs">ধাপ ১</div>
                  <div className="text-xs sm:text-sm truncate">ব্যক্তিগত তথ্য</div>
                </div>

                {/* Step 2 Indicator */}
                <div
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    currentStep === 2
                      ? "border-acs-emerald-800 bg-emerald-50/70 text-acs-emerald-950 font-bold"
                      : currentStep > 2
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold"
                      : "border-slate-200 bg-acs-paper text-slate-400"
                  }`}
                >
                  <div className="text-xs">ধাপ ২</div>
                  <div className="text-xs sm:text-sm truncate">তহবিল ও শেয়ার</div>
                </div>

                {/* Step 3 Indicator */}
                <div
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    currentStep === 3
                      ? "border-acs-emerald-800 bg-emerald-50/70 text-acs-emerald-950 font-bold"
                      : "border-slate-200 bg-acs-paper text-slate-400"
                  }`}
                >
                  <div className="text-xs">ধাপ ৩</div>
                  <div className="text-xs sm:text-sm truncate">অঙ্গীকার ও পর্যালোচনা</div>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-800 flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* STEP 1: Personal Information & Password */}
            {currentStep === 1 && (
              <form onSubmit={handleNextStep1} className="space-y-5">
                <Input
                  id="reg-fullName"
                  label="আবেদনকারীর পূর্ণ নাম (বাংলা বা ইংরেজি)"
                  placeholder="যেমন: মুহাম্মাদ আব্দুল্লাহ"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  leftIcon={<User className="w-4 h-4" />}
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    id="reg-phone"
                    label="সক্রিয় মোবাইল নম্বর"
                    type="tel"
                    placeholder="018XXXXXXXX"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    leftIcon={<Phone className="w-4 h-4" />}
                    helperText="লগইন ও কিস্তি সংক্রান্ত বার্তার জন্য ব্যবহৃত হবে"
                    required
                  />

                  <Input
                    id="reg-email"
                    label="ইমেইল ঠিকানা (ঐচ্ছিক)"
                    type="email"
                    placeholder="example@mail.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    leftIcon={<Mail className="w-4 h-4" />}
                  />
                </div>

                {/* Password & Live Strength */}
                <div>
                  <Input
                    id="reg-password"
                    label="অ্যাকাউন্ট পাসওয়ার্ড"
                    type={showPassword ? "text" : "password"}
                    placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    leftIcon={<Lock className="w-4 h-4" />}
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                        className="p-1.5 text-slate-400 hover:text-slate-600 focus:outline-none focus:text-acs-emerald-800 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                    required
                  />

                  {formData.password && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden flex gap-1">
                        <div
                          className={`h-full ${passwordStrength.color} transition-all`}
                          style={{ width: `${(passwordStrength.score / 4) * 100}%` }}
                        />
                      </div>
                      <span className={`text-xs font-bold ${passwordStrength.text}`}>
                        পাসওয়ার্ড: {passwordStrength.label}
                      </span>
                    </div>
                  )}
                </div>

                {/* Gender / Membership Category */}
                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-2">
                    সদস্যতার ধরন ও লিঙ্গ
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: "male" })}
                      className={`p-3.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                        formData.gender === "male"
                          ? "border-acs-emerald-800 bg-emerald-50 text-acs-emerald-950 ring-1 ring-acs-emerald-800"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <User className="w-4 h-4" />
                      <span>পুরুষ সদস্য (সরাসরি)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: "female" })}
                      className={`p-3.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                        formData.gender === "female"
                          ? "border-acs-emerald-800 bg-emerald-50 text-acs-emerald-950 ring-1 ring-acs-emerald-800"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>মহিলা সদস্য (অভিভাবক মারফত)</span>
                    </button>
                  </div>
                </div>

                {/* Conditional Female Guardian Fields */}
                {formData.gender === "female" && (
                  <div className="p-4 bg-amber-50/70 rounded-xl border border-amber-200 space-y-3">
                    <div className="text-xs text-amber-900 leading-relaxed font-medium">
                      নীতিমালা অনুযায়ী: মহিলা সদস্য অন্য কোন পরিচিত বা দায়িত্বশীল পুরুষ সদস্যদের মাধ্যমে তার সদস্য পদ অর্জন করবেন।
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        id="reg-proxyName"
                        label="অভিভাবক / প্রতিনিধির পূর্ণ নাম"
                        placeholder="যেমন: মুহাম্মাদ ইউসুফ"
                        value={formData.proxyName}
                        onChange={(e) => setFormData({ ...formData, proxyName: e.target.value })}
                        required
                      />

                      <Input
                        id="reg-proxyPhone"
                        label="প্রতিনিধির মোবাইল নম্বর / সদস্য আইডি"
                        placeholder="017XXXXXXXX"
                        value={formData.proxyPhone}
                        onChange={(e) => setFormData({ ...formData, proxyPhone: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {/* Next Step CTA */}
                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <Button type="submit" variant="primary" size="lg" className="font-bold gap-2">
                    <span>পরবর্তী ধাপে যান</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </form>
            )}

            {/* STEP 2: Fund Allocation & Interactive Share Calculator */}
            {currentStep === 2 && (
              <div className="space-y-6">
                {/* Fund Selection Cards */}
                <div>
                  <label className="text-sm font-semibold text-slate-800 block mb-2">
                    তহবিলের ধরন নির্বাচন
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Investment Fund */}
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, fundType: "INVESTMENT" })}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        formData.fundType === "INVESTMENT"
                          ? "border-acs-gold-600 bg-amber-50/50 ring-1 ring-acs-gold-600 text-slate-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-acs-emerald-950">ACS Investment Fund</span>
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            formData.fundType === "INVESTMENT"
                              ? "border-acs-gold-600 bg-acs-gold-600 text-white"
                              : "border-slate-300"
                          }`}
                        >
                          {formData.fundType === "INVESTMENT" && <Check className="w-3 h-3" />}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-acs-gold-800 mb-1">
                        <TrendingUp className="w-3.5 h-3.5 shrink-0 text-acs-gold-700" aria-hidden="true" />
                        <span>ব্যবসায়িক অংশীদারিত্ব (৬০% লভ্যাংশ বণ্টন)</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        মুরাবাহা ও বাণিজ্যিক প্রকল্পে বিনিয়োগ। অর্জিত নিট মুনাফার ৬০% সদস্যদের মাঝে বণ্টন করা হয়।
                      </p>
                    </button>

                    {/* Savings Fund */}
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, fundType: "SAVINGS" })}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        formData.fundType === "SAVINGS"
                          ? "border-acs-emerald-800 bg-emerald-50/50 ring-1 ring-acs-emerald-800 text-slate-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-acs-emerald-950">ACS Savings Fund</span>
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            formData.fundType === "SAVINGS"
                              ? "border-acs-emerald-800 bg-acs-emerald-800 text-white"
                              : "border-slate-300"
                          }`}
                        >
                          {formData.fundType === "SAVINGS" && <Check className="w-3 h-3" />}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-acs-emerald-800 mb-1">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-acs-emerald-700" aria-hidden="true" />
                        <span>মূলধন সংরক্ষণ (০% মুনাফা)</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        সুদমুক্ত নিরাপদ আমানত। মূলধন সম্পূর্ণ অক্ষত থাকে এবং নিয়ম অনুযায়ী সঞ্চিত অর্থ উত্তোলনযোগ্য।
                      </p>
                    </button>
                  </div>
                </div>

                {/* Interactive Share Stepper & Counter */}
                <div className="bg-acs-paper p-5 rounded-2xl border border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <label className="text-sm font-bold text-slate-800 block">
                        শেয়ার সংখ্যা নির্ধারণ
                      </label>
                      <span className="text-xs text-slate-500">
                        ১টি শেয়ার = ১,০০০ টাকা/মাসিক কিস্তি
                      </span>
                    </div>

                    {/* Stepper Buttons & Direct Input (Unlimited Shares) */}
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={decrementShares}
                        disabled={formData.activeShares <= 1}
                        className="w-10 h-10 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        aria-label="শেয়ার কমান"
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      <div className="flex items-center gap-1.5">
                        <input
                          id="active-shares-input"
                          type="number"
                          min="1"
                          value={formData.activeShares}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            setFormData((prev) => ({
                              ...prev,
                              activeShares: isNaN(val) || val < 1 ? 1 : val,
                            }));
                          }}
                          className="w-20 text-center text-xl font-bold text-acs-emerald-950 font-body border border-slate-300 rounded-lg py-1 px-2 focus:outline-none focus:ring-2 focus:ring-acs-gold-500"
                          aria-label="শেয়ার সংখ্যা"
                        />
                        <span className="text-xs text-slate-500">টি শেয়ার</span>
                      </div>

                      <button
                        type="button"
                        onClick={incrementShares}
                        className="w-10 h-10 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors"
                        aria-label="শেয়ার বাড়ান"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Select Preset Chips */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                    <span className="text-xs font-semibold text-slate-500 mr-1">দ্রুত নির্বাচন:</span>
                    {[1, 2, 5, 10, 20, 50, 100].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setShareCount(num)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                          formData.activeShares === num
                            ? "bg-acs-emerald-800 text-white"
                            : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {toBengaliNumerals(num)} শেয়ার
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Financial Breakdown Card (Solid background, zero gradients) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                  <div className="text-sm font-bold text-slate-800 flex items-center justify-between pb-2 border-b border-slate-100">
                    <span>আর্থিক প্রতিশ্রুতির হিসাব বিবরণী</span>
                    <span className="text-xs font-semibold text-acs-emerald-800">
                      নিয়মিত সংগ্রহ: প্রতি মাসের ১–১০ তারিখ
                    </span>
                  </div>

                  <div className="space-y-2 text-sm text-slate-600">
                    <div className="flex justify-between items-center">
                      <span>মাসিক নির্ধারিত কিস্তি:</span>
                      <strong className="text-slate-900 font-bold">{formatBDT(monthlyAmount)}</strong>
                    </div>

                    <div className="flex justify-between items-center">
                      <span>এককালীন পাস-বই ইস্যু ফি (১০০ টাকা/শেয়ার):</span>
                      <strong className="text-acs-gold-800 font-bold">{formatBDT(passbookFee)}</strong>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-xs text-slate-500">
                      <span>বাৎসরিক মোট সঞ্চিত মূলধন (১২ মাস):</span>
                      <span className="font-semibold text-slate-700">{formatBDT(annualSavings)}</span>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-base font-bold text-acs-emerald-950">
                      <span>প্রথম মাসে সর্বমোট প্রদেয়:</span>
                      <span className="text-lg">{formatBDT(totalFirstMonth)}</span>
                    </div>
                  </div>
                </div>

                {/* Step Navigation */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(1)}
                    className="gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>পূর্ববর্তী ধাপ</span>
                  </Button>

                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleNextStep2}
                    className="font-bold gap-2"
                  >
                    <span>পর্যালোচনা ধাপে যান</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 3: Review Intake Voucher & Terms Agreement */}
            {currentStep === 3 && (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Membership Intake Slip / Voucher */}
                <div className="bg-acs-paper p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div>
                      <h2 className="text-base font-normal text-slate-900">
                        আবেদনপত্রের খসড়া পর্যালোচনা
                      </h2>
                      <p className="text-xs text-slate-500">
                        তথ্য সঠিক আছে কিনা দেখে হিসাব তৈরি করুন
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="text-xs font-normal text-acs-emerald-800 hover:underline"
                    >
                      তথ্য পরিবর্তন করুন
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-slate-400 block mb-0.5">আবেদনকারীর পূর্ণ নাম</span>
                      <span className="text-sm font-normal text-slate-900">{formData.fullName}</span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-slate-400 block mb-0.5">মোবাইল নম্বর</span>
                      <span className="text-sm font-normal text-slate-900">{formData.phone}</span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-slate-400 block mb-0.5">সদস্যতার ক্যাটাগরি</span>
                      <span className="text-sm font-normal text-slate-900">
                        {formData.gender === "male"
                          ? "পুরুষ সদস্য (সরাসরি)"
                          : `মহিলা সদস্য (${formData.proxyName || "অভিভাবক মারফত"})`}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-slate-400 block mb-0.5">নির্বাচিত তহবিল</span>
                      <span className="text-sm font-normal text-slate-900">
                        {formData.fundType === "INVESTMENT"
                          ? "ACS Investment Fund"
                          : "ACS Savings Fund"}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-slate-400 block mb-0.5">শেয়ার সংখ্যা ও মাসিক কিস্তি</span>
                      <span className="text-sm font-normal text-slate-900">
                        {toBengaliNumerals(formData.activeShares)} টি শেয়ার ({formatBDT(monthlyAmount)}/মাস)
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-slate-400 block mb-0.5">এককালীন পাস-বই ফি</span>
                      <span className="text-sm font-normal text-slate-900">{formatBDT(passbookFee)}</span>
                    </div>
                  </div>

                  {/* Summary Total Banner */}
                  <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 flex items-center justify-between text-sm">
                    <span className="font-normal text-slate-800">প্রথম মাসের সর্বমোট প্রদেয়:</span>
                    <strong className="text-xl font-normal text-acs-emerald-950 font-body">
                      {formatBDT(totalFirstMonth)}
                    </strong>
                  </div>
                </div>

                {/* Terms & Cooperative Policies Agreement */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white">
                  <label className="flex items-start gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.agreeTerms}
                      onChange={(e) => setFormData({ ...formData, agreeTerms: e.target.checked })}
                      className="mt-1 h-4 w-4 rounded border-slate-300 accent-acs-emerald-800 focus:ring-acs-gold-500"
                    />
                    <span className="text-xs text-slate-700 leading-relaxed">
                      আমি আল-ইফাদা কো-অপারেটিভ সেভিংসের মূলনীতি, প্রতি ইংরেজি মাসের{" "}
                      <strong className="font-normal text-slate-900">১ থেকে ১০ তারিখের মধ্যে</strong> নিয়মিত কিস্তি
                      জমাদানের বাধ্যবাধকতা এবং শরীয়াহভিত্তিক সকল সমবায় বিধিবিধান সজ্ঞানে মেনে নিয়ে সদস্য হিসাব তৈরি করছি।
                    </span>
                  </label>
                </div>

                {/* Step Navigation & Submission */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(2)}
                    className="gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>পূর্ববর্তী ধাপ</span>
                  </Button>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="font-bold shadow-sm"
                    isLoading={isLoading}
                  >
                    হিসাব তৈরি করে ড্যাশবোর্ডে যান
                  </Button>
                </div>
              </form>
            )}
          </div>
      </div>
    </div>
  );
}
