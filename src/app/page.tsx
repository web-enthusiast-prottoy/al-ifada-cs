"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  X,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  Calendar,
  Scale,
  Briefcase,
  Coins,
  Clock,
  Ban,
  TrendingDown,
  Sparkles,
  Percent,
  Wallet,
  Building,
  Layers,
  ArrowUpRight,
  Minus,
  Plus,
  Quote,
  User,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { toBengaliNumerals, formatBDT } from "@/lib/utils";

const SHARIAH_MODES = [
  {
    id: "mudaraba",
    name: "মুদারাবা",
    choice: "একজন পুঁজি দেন, অন্যজন ব্যবসা চালান",
    exampleTitle: "পাইকারি ব্যবসার উদাহরণ",
    example: "ধরুন, আল-ইফাদা পুঁজি দিল। একজন ব্যবসায়ী সেই টাকায় পণ্য কেনাবেচা করলেন। লাভ হলে চুক্তি অনুযায়ী ভাগ হবে।",
    equation: ["মূলধন", "ব্যবসা পরিচালনা", "লাভের ভাগ"],
    rule: "লোকসান হলে পুঁজির ক্ষতি পুঁজি সরবরাহকারী বহন করেন। ব্যবসায়ী তাঁর শ্রমের ক্ষতি মেনে নেন।",
  },
  {
    id: "musharaka",
    name: "মুশারাকা",
    choice: "সবাই মিলে পুঁজি দিয়ে ব্যবসা করেন",
    exampleTitle: "যৌথ ব্যবসার উদাহরণ",
    example: "ধরুন, আল-ইফাদা ও অন্য অংশীদাররা মিলে পুঁজি দিলেন। সেই পুঁজিতে পণ্য কেনাবেচা হলো। লাভ চুক্তি অনুযায়ী ভাগ হবে।",
    equation: ["যৌথ মূলধন", "ব্যবসা", "লাভের ভাগ"],
    rule: "লোকসান হলে যার যতটুকু পুঁজি আছে, সে অনুপাতে ক্ষতি বহন করবেন।",
  },
  {
    id: "murabaha",
    name: "বাই মুরাবাহা",
    choice: "কেনা দাম জানিয়ে পণ্য বিক্রি করা হয়",
    exampleTitle: "পণ্য বিক্রির উদাহরণ",
    example: "ধরুন, আল-ইফাদা পাইকারি বাজার থেকে পণ্য কিনল। ক্রেতাকে কেনা দাম ও লাভ জানিয়ে বিক্রির দাম ঠিক করল।",
    equation: ["কেনা দাম", "জানানো লাভ", "বিক্রির দাম"],
    rule: "ক্রেতা কেনা দাম ও লাভ আগে থেকেই জানবেন। গোপন খরচ বা বাড়তি সুদ যোগ করা হবে না।",
  },
  {
    id: "muajjal",
    name: "বাই মুয়াজ্জাল",
    choice: "কিস্তিতে পণ্য বিক্রি করা হয়",
    exampleTitle: "দোকানের মালামালের উদাহরণ",
    example: "ধরুন, আল-ইফাদা একজন দোকানদারকে মালামাল বিক্রি করল। তিনি আগে ঠিক করা কিস্তিতে দাম পরিশোধ করবেন।",
    equation: ["পণ্য", "আগে ঠিক করা কিস্তি", "দাম পরিশোধ"],
    rule: "বিক্রির সময়েই মোট দাম ও কিস্তির সময় ঠিক হবে। দেরি হলে বাড়তি সুদ বা জরিমানা নেওয়া হবে না।",
  },
  {
    id: "salam",
    name: "বাই সালাম",
    choice: "আগাম দাম দিয়ে পরে পণ্য নেওয়া হয়",
    exampleTitle: "ফসল কেনার উদাহরণ",
    example: "ধরুন, একজন চাষি ফসল তোলার আগে দাম পেলেন। চুক্তিতে ঠিক করা সময়ে তিনি ফসল সরবরাহ করবেন।",
    equation: ["আগাম দাম", "নির্ধারিত ফসল", "পরে সরবরাহ"],
    rule: "কোন পণ্য, কতটুকু, কী মানের এবং কবে সরবরাহ হবে—সব চুক্তির শুরুতে লিখে ঠিক করতে হবে।",
  },
  {
    id: "ijarah",
    name: "ইজারা",
    choice: "যন্ত্রপাতি বা গাড়ি ভাড়া দেওয়া হয়",
    exampleTitle: "কৃষি যন্ত্র ভাড়ার উদাহরণ",
    example: "ধরুন, আল-ইফাদা একটি কৃষি যন্ত্র কিনল। একজন উদ্যোক্তা নির্দিষ্ট ভাড়ায় সেটি ব্যবহার করবেন।",
    equation: ["মালিকানাধীন যন্ত্র", "ব্যবহারের সুযোগ", "নির্ধারিত ভাড়া"],
    rule: "যন্ত্রের মালিকানা ও মূল রক্ষণাবেক্ষণের দায় আল-ইফাদার থাকবে।",
  },
];

export default function HomePage() {
  const [shares, setShares] = useState<number>(3);
  const [activeFundTab, setActiveFundTab] = useState<"investment" | "savings">("investment");
  const [selectedMode, setSelectedMode] = useState<string>("mudaraba");
  const [activeCharterTab, setActiveCharterTab] = useState<"haram" | "halal">("haram");

  const monthlyCommitment = shares * 1000;
  const yearlyAccumulation = shares * 12000;
  // Simulated return on investment (60% shareholder pool from 10% gross business profit)
  const estimatedAnnualReturn = Math.round(yearlyAccumulation * 0.1 * 0.6);

  const activeModeData =
    SHARIAH_MODES.find((m) => m.id === selectedMode) || SHARIAH_MODES[0];

  return (
    <div className="flex flex-col min-h-screen bg-acs-paper text-slate-800 antialiased selection:bg-acs-gold-100 selection:text-acs-emerald-950">
      <Navbar />

      <main className="flex-grow">
        {/* ========================================================= */}
        {/* 1. HERO SECTION: MINIMAL, PUNCHY & VISUALLY STUNNING       */}
        {/* ========================================================= */}
        <section className="relative bg-acs-emerald-950 text-white pt-20 pb-32 lg:pt-28 lg:pb-44 overflow-hidden border-b-2 border-acs-gold-600/30">
          {/* Subtle Ambient Waves (Option B: Halal Capital Flow) */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden select-none" aria-hidden="true">
            {/* Soft Ambient Radiance */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-acs-emerald-700/20 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[450px] h-[250px] bg-acs-gold-600/10 rounded-full blur-[100px] pointer-events-none" />

            {/* Organic Swaying Ambient Waves (Shifted downward for clean CTA separation) */}
            <div className="absolute -bottom-8 sm:-bottom-12 lg:-bottom-16 -left-[10%] -right-[10%] w-[120%] h-[200px] sm:h-[250px] lg:h-[270px] opacity-45 pointer-events-none">
              <svg
                viewBox="0 0 1600 320"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                preserveAspectRatio="none"
                className="w-full h-full"
              >
                {/* Wave 1 - Deep Background Flow */}
                <path
                  className="animate-wave-slow fill-acs-emerald-900/50"
                  d="M-80,160 C260,110 520,210 800,160 C1080,110 1340,190 1680,140 L1680,320 L-80,320 Z"
                />
                {/* Wave 2 - Midground Flow with Subtle Gold Hairline */}
                <path
                  className="animate-wave-medium fill-acs-emerald-800/35"
                  d="M-80,190 C340,140 620,230 920,180 C1220,130 1440,210 1680,170 L1680,320 L-80,320 Z"
                />
                <path
                  className="animate-wave-medium stroke-acs-gold-400/30 stroke-[2]"
                  d="M-80,190 C340,140 620,230 920,180 C1220,130 1440,210 1680,170"
                />
                {/* Wave 3 - Gentle Foreground Ripple */}
                <path
                  className="animate-wave-fast fill-acs-emerald-950/70"
                  d="M-80,220 C300,180 580,240 880,200 C1160,160 1400,230 1680,195 L1680,320 L-80,320 Z"
                />
              </svg>
            </div>
          </div>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="flex flex-col items-center gap-6"
            >
              {/* Primary Headline: 400 weight & comfortable line-height via CSS variable */}
              <h1 className="hero-title text-4xl sm:text-5xl md:text-6xl lg:text-7xl text-white tracking-normal font-normal max-w-3xl">
                হালাল উপার্জনে{" "}
                <span className="text-acs-gold-400">
                  বিশ্বস্ত সমবায়
                </span>
              </h1>

              {/* Streamlined Centered Subhead */}
              <p className="text-slate-200 text-base sm:text-lg leading-relaxed max-w-2xl font-normal">
                আপনার কষ্টার্জিত টাকার শতভাগ নিরাপদ সঞ্চয় আর হালাল ব্যবসার লাভ নিয়েই আল-ইফাদা সমবায়। কোনো সুদ নেই, কোনো গোপন চার্জ নেই।
              </p>

              {/* Centered Unified System CTAs */}
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <Link href="/apply">
                  <Button variant="primary" size="lg" className="gap-2 font-semibold shadow-md px-8">
                    <span>সদস্য হওয়ার আবেদন</span>
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>

                <Link href="#calculator">
                  <Button variant="outline-dark" size="lg" className="font-semibold px-8">
                    মুনাফা ক্যালকুলেটর
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 2. THE MORAL TRUTH: TRADE VS RIBA (VISUAL COMPARISON)     */}
        {/* ========================================================= */}
        <section id="charter" className="py-16 lg:py-24 bg-white border-b border-slate-200">
          <motion.div
            className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            {/* Header with requested typography */}
            <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-14">
              <h2 className="text-heading-h2 font-extrabold text-acs-slate-900 tracking-tight leading-snug">
                আল্লাহ সুদকে করেছেন হারাম আর ব্যাবসাকে করেছেন হালাল।
              </h2>
              <p className="mt-3 text-slate-600 text-base sm:text-lg font-medium">
                কোন পথটি বেছে নেবেন তা আপনার সিদ্ধান্ত
              </p>
            </div>

            {/* Clean Minimal Side-by-Side Comparison Cards inspired by reference image */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
              
              {/* Left Card: সুদভিত্তিক ব্যবস্থা */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="pb-4 sm:pb-5 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-xl sm:text-2xl font-normal text-slate-900 tracking-normal">
                      সুদভিত্তিক ব্যবস্থা
                    </h3>
                    <span className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200/80 px-3 py-1 rounded-full">
                      হারাম
                    </span>
                  </div>

                  <ul className="mt-5 sm:mt-6 space-y-4 sm:space-y-4.5 text-sm sm:text-base text-slate-700">
                    <li className="flex items-start gap-3.5 sm:gap-4 pb-4 sm:pb-4.5 border-b border-slate-100/80">
                      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                        <X className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                      <span className="leading-relaxed pt-0.5">ব্যবসা না চললেও কিস্তি ও একতরফা সুদের জোরপূর্বক চাপ</span>
                    </li>
                    <li className="flex items-start gap-3.5 sm:gap-4 pb-4 sm:pb-4.5 border-b border-slate-100/80">
                      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                        <X className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                      <span className="leading-relaxed pt-0.5">টাকা খাটিয়ে টাকা আদায়, বাস্তব কোনো পণ্য কেনাবেচা নেই</span>
                    </li>
                    <li className="flex items-start gap-3.5 sm:gap-4">
                      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                        <X className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                      <span className="leading-relaxed pt-0.5">বিলম্বে চক্রবৃদ্ধি জরিমানা ও স্থায়ী ঋণের বোঝা</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Right Card: আল-ইফাদার পদ্ধতি */}
              <div className="bg-acs-emerald-900 text-white rounded-2xl border border-acs-gold-500/30 shadow-md shadow-emerald-950/20 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="pb-4 sm:pb-5 border-b border-acs-emerald-800/80 flex items-center justify-between">
                    <h3 className="text-xl sm:text-2xl font-normal text-white tracking-normal">
                      আল-ইফাদার পদ্ধতি
                    </h3>
                    <span className="text-xs font-semibold text-acs-gold-400 bg-acs-gold-500/15 border border-acs-gold-500/30 px-3 py-1 rounded-full">
                      হালাল
                    </span>
                  </div>

                  <ul className="mt-5 sm:mt-6 space-y-4 sm:space-y-4.5 text-sm sm:text-base text-slate-100">
                    <li className="flex items-start gap-3.5 sm:gap-4 pb-4 sm:pb-4.5 border-b border-acs-emerald-800/60">
                      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-acs-gold-500/15 border border-acs-gold-400/35 text-acs-gold-400 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                        <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                      </div>
                      <span className="leading-relaxed pt-0.5">বাস্তব ব্যবসায় বিনিয়োগ এবং প্রকৃত লাভের সমান অংশীদারিত্ব</span>
                    </li>
                    <li className="flex items-start gap-3.5 sm:gap-4 pb-4 sm:pb-4.5 border-b border-acs-emerald-800/60">
                      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-acs-gold-500/15 border border-acs-gold-400/35 text-acs-gold-400 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                        <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                      </div>
                      <span className="leading-relaxed pt-0.5">বাস্তব পণ্য কেনাবেচা ও স্বচ্ছ শরীয়াহভিত্তিক নীতিমালা</span>
                    </li>
                    <li className="flex items-start gap-3.5 sm:gap-4">
                      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-acs-gold-500/15 border border-acs-gold-400/35 text-acs-gold-400 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                        <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                      </div>
                      <span className="leading-relaxed pt-0.5">বিপদে সম্পূর্ণ সুদমুক্ত ধার (কর্জে হাসানা) ও আমানতের নিরাপত্তা</span>
                    </li>
                  </ul>
                </div>
              </div>

            </div>

            {/* Quranic Ayah Inscription Footer */}
            <div className="mt-12 text-center border-t border-slate-100 pt-10">
              <p className="text-2xl sm:text-3xl text-acs-emerald-950 font-bold leading-relaxed tracking-wide">
                وَأَحَلَّ ٱللَّهُ ٱلْبَيْعَ وَحَرَّمَ ٱلرِّبَوٰا۟
              </p>
              <p className="mt-3 text-base text-slate-700 font-medium">
                &quot;আল্লাহ ব্যবসাকে হালাল এবং সুদকে হারাম করেছেন।&quot;
              </p>
              <p className="mt-1 text-sm text-slate-400 font-semibold tracking-wide">
                সূরা আল-বাকারা, আয়াত ২৭৫
              </p>
            </div>

          </motion.div>
        </section>
        {/* ========================================================= */}
        {/* 3. FUND SELECTOR — VERTICAL RAIL + DETAIL PANEL (OPTION B) */}
        {/* ========================================================= */}
        <section id="funds" className="py-16 lg:py-24 bg-acs-paper border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

            {/* Section Header */}
            <div className="max-w-3xl mb-8 sm:mb-10">
              <h2 className="text-heading-h2 font-extrabold text-acs-slate-900 tracking-tight leading-snug">
                আপনার পছন্দমতো সঞ্চয়ের মাধ্যম বেছে নিন
              </h2>
              <p className="mt-2 text-slate-600 text-base sm:text-lg">
                আপনার লক্ষ্য ও সামর্থ্য দিয়ে শুরু করুন।
              </p>
            </div>

            {/* Compound Interactive Card */}
            <div className="rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden bg-[#f4f7f4] flex flex-col lg:flex-row items-stretch">
              
              {/* Left Column: Fixed border width to eliminate layout shift, text on one line */}
              <div className="lg:w-[40%] p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-normal text-slate-900 tracking-tight mb-6">
                    কোনটি আপনার জন্য?
                  </h3>

                  <div className="space-y-4">
                    {/* Option 1: Investment Fund */}
                    <button
                      onClick={() => setActiveFundTab("investment")}
                      aria-pressed={activeFundTab === "investment"}
                      className={`group w-full text-left p-4 sm:p-5 rounded-2xl border transition-colors duration-150 cursor-pointer flex items-center gap-3.5 sm:gap-4 ${
                        activeFundTab === "investment"
                          ? "bg-white border-acs-emerald-800 shadow-md shadow-emerald-950/5"
                          : "bg-white/70 border-slate-200 hover:bg-white hover:border-slate-300"
                      }`}
                    >
                      {/* Modern Icon Badge */}
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                        activeFundTab === "investment"
                          ? "bg-acs-emerald-800 text-acs-gold-400"
                          : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                      }`}>
                        <TrendingUp className="w-5 h-5" />
                      </div>

                      {/* Text label */}
                      <div className="flex-1 min-w-0">
                        <strong className={`text-base font-bold block leading-snug truncate transition-colors ${
                          activeFundTab === "investment" ? "text-slate-900" : "text-slate-700"
                        }`}>
                          ব্যবসার লাভে অংশ নিতে চাই
                        </strong>
                        <span className="text-xs text-slate-500 font-medium mt-0.5 block truncate">
                          ACS Investment Fund
                        </span>
                      </div>
                    </button>

                    {/* Option 2: Savings Fund */}
                    <button
                      onClick={() => setActiveFundTab("savings")}
                      aria-pressed={activeFundTab === "savings"}
                      className={`group w-full text-left p-4 sm:p-5 rounded-2xl border transition-colors duration-150 cursor-pointer flex items-center gap-3.5 sm:gap-4 ${
                        activeFundTab === "savings"
                          ? "bg-white border-acs-emerald-800 shadow-md shadow-emerald-950/5"
                          : "bg-white/70 border-slate-200 hover:bg-white hover:border-slate-300"
                      }`}
                    >
                      {/* Modern Icon Badge */}
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                        activeFundTab === "savings"
                          ? "bg-acs-emerald-800 text-acs-gold-400"
                          : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                      }`}>
                        <ShieldCheck className="w-5 h-5" />
                      </div>

                      {/* Text label */}
                      <div className="flex-1 min-w-0">
                        <strong className={`text-base font-bold block leading-snug truncate transition-colors ${
                          activeFundTab === "savings" ? "text-slate-900" : "text-slate-700"
                        }`}>
                          শুধু সঞ্চয় রাখতে চাই
                        </strong>
                        <span className="text-xs text-slate-500 font-medium mt-0.5 block truncate">
                          ACS Savings Fund
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Left Bottom Mini Note */}
                <div className="mt-8 pt-4 border-t border-slate-200/60 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">নোট:</span> যে কোনো সময় লিখিত নোটিশ দিয়ে ফান্ড পরিবর্তন বা উত্তোলন করা যায়।
                </div>
              </div>

              {/* Right Column: Deep Solid Emerald Showcase Panel with uniform height and identical content footprint */}
              <div className="lg:w-[60%] bg-[#032313] text-white p-7 sm:p-10 lg:p-12 flex flex-col justify-between">
                <AnimatePresence mode="wait">
                  {activeFundTab === "investment" ? (
                    <motion.div
                      key="investment-details"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="space-y-6 sm:space-y-8"
                    >
                      {/* Top Header — unified length */}
                      <div>
                        <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-normal leading-snug">
                          ব্যবসার লাভে আপনার অংশ
                        </h3>
                        <p className="text-sm sm:text-base text-slate-200 mt-2 leading-relaxed">
                          বাস্তব হালাল পণ্য কেনাবেচা ও উৎপাদনমুখী ব্যবসায় বিনিয়োগ।
                        </p>
                      </div>

                      {/* Prominent Hero Stat — strictly centered vertically */}
                      <div className="py-2 flex items-center gap-4 sm:gap-6 min-h-[76px]">
                        <span className="text-5xl sm:text-6xl lg:text-7xl font-black text-acs-gold-400 font-body tracking-tight leading-none flex-shrink-0">
                          ৬০%
                        </span>
                        <div className="flex flex-col justify-center">
                          <strong className="text-sm sm:text-base font-semibold text-slate-100 block leading-snug">
                            ব্যবসার লাভ থেকে সদস্য বণ্টন পুল
                          </strong>
                          <span className="text-xs text-slate-400 mt-1 block">
                            শেয়ারের আনুপাতিক হারে সমান বণ্টন
                          </span>
                        </div>
                      </div>

                      {/* Specs Row */}
                      <div className="border-t border-white/10 pt-6 sm:pt-7">
                        <div className="grid grid-cols-3 gap-3 sm:gap-6">
                          <div>
                            <span className="text-xl sm:text-2xl font-bold text-white font-body block leading-none">
                              ৳১,০০০
                            </span>
                            <span className="text-xs sm:text-sm text-slate-300 mt-1.5 block">
                              মাসিক কিস্তি
                            </span>
                          </div>
                          <div>
                            <span className="text-xl sm:text-2xl font-bold text-white font-body block leading-none">
                              ৩০ দিন
                            </span>
                            <span className="text-xs sm:text-sm text-slate-300 mt-1.5 block">
                              উত্তোলন নোটিশ
                            </span>
                          </div>
                          <div>
                            <span className="text-xl sm:text-2xl font-bold text-acs-gold-400 font-body block leading-none">
                              ০% ফি
                            </span>
                            <span className="text-xs sm:text-sm text-slate-300 mt-1.5 block">
                              কোনো চার্জ নেই
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Action Row */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                        <Link href="/apply">
                          <button className="bg-acs-gold-500 hover:bg-acs-gold-400 text-acs-slate-900 font-bold px-7 py-3.5 rounded-xl shadow-md transition-all inline-flex items-center gap-2 text-sm sm:text-base cursor-pointer">
                            <span>এই মাধ্যম বেছে নিন</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </Link>

                        <Link
                          href="/apply"
                          className="text-slate-300 hover:text-white text-xs sm:text-sm font-semibold underline underline-offset-4 inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <span>সদস্য হওয়ার নিয়মাবলী</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="savings-details"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="space-y-6 sm:space-y-8"
                    >
                      {/* Top Header — unified length */}
                      <div>
                        <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-normal leading-snug">
                          নিরাপদ আমানত সংরক্ষণ
                        </h3>
                        <p className="text-sm sm:text-base text-slate-200 mt-2 leading-relaxed">
                          কোনো ব্যবসায়িক ঝুঁকি ছাড়া আসল টাকা সম্পূর্ণ সুরক্ষিত রাখুন।
                        </p>
                      </div>

                      {/* Prominent Hero Stat — strictly centered vertically */}
                      <div className="py-2 flex items-center gap-4 sm:gap-6 min-h-[76px]">
                        <span className="text-5xl sm:text-6xl lg:text-7xl font-black text-white font-body tracking-tight leading-none flex-shrink-0">
                          ১০০%
                        </span>
                        <div className="flex flex-col justify-center">
                          <strong className="text-sm sm:text-base font-semibold text-slate-100 block leading-snug">
                            মূলধন আমানত গ্যারান্টি
                          </strong>
                          <span className="text-xs text-slate-400 mt-1 block">
                            নিখাদ সুদমুক্ত মূলধন হেফাজত
                          </span>
                        </div>
                      </div>

                      {/* Specs Row */}
                      <div className="border-t border-white/10 pt-6 sm:pt-7">
                        <div className="grid grid-cols-3 gap-3 sm:gap-6">
                          <div>
                            <span className="text-xl sm:text-2xl font-bold text-white font-body block leading-none">
                              ৳১,০০০
                            </span>
                            <span className="text-xs sm:text-sm text-slate-300 mt-1.5 block">
                              মাসিক কিস্তি
                            </span>
                          </div>
                          <div>
                            <span className="text-xl sm:text-2xl font-bold text-white font-body block leading-none">
                              ৭ দিন
                            </span>
                            <span className="text-xs sm:text-sm text-slate-300 mt-1.5 block">
                              দ্রুত ফেরত
                            </span>
                          </div>
                          <div>
                            <span className="text-xl sm:text-2xl font-bold text-emerald-400 font-body block leading-none">
                              ০% সুদ
                            </span>
                            <span className="text-xs sm:text-sm text-slate-300 mt-1.5 block">
                              কোনো সুদ নেই
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Action Row */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                        <Link href="/apply">
                          <button className="bg-acs-gold-500 hover:bg-acs-gold-400 text-acs-slate-900 font-bold px-7 py-3.5 rounded-xl shadow-md transition-all inline-flex items-center gap-2 text-sm sm:text-base cursor-pointer">
                            <span>এই মাধ্যম বেছে নিন</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </Link>

                        <Link
                          href="/apply"
                          className="text-slate-300 hover:text-white text-xs sm:text-sm font-semibold underline underline-offset-4 inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <span>সদস্য হওয়ার নিয়মাবলী</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

            </div>

          </div>
        </section>

        <section id="modes" className="scroll-mt-20 py-16 lg:py-24 bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h2 className="text-heading-h2 text-acs-emerald-950">
                আমরা যেসব ইসলামী পদ্ধতিতে বিনিয়োগ করি
              </h2>
              <p className="mt-2 text-slate-700">
                পরিচিত ভাষায় একটি পদ্ধতি বেছে নিন, তারপর উদাহরণ দেখুন।
              </p>
            </div>

            <div className="grid lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] border-t border-acs-emerald-100">
              <div className="lg:border-r border-acs-emerald-100 lg:pr-5 pt-5">
                <h3 className="text-2xl text-acs-emerald-950 mb-3">কীভাবে ব্যবসা হয়?</h3>
                <select
                  value={selectedMode}
                  onChange={(event) => setSelectedMode(event.target.value)}
                  aria-label="বিনিয়োগ পদ্ধতি বেছে নিন"
                  className="lg:hidden w-full min-h-12 px-4 bg-white border border-acs-emerald-800 rounded-md text-acs-emerald-950"
                >
                  {SHARIAH_MODES.map((mode) => (
                    <option key={mode.id} value={mode.id}>{mode.choice}</option>
                  ))}
                </select>
                <div className="hidden lg:flex flex-col gap-1" role="group" aria-label="বিনিয়োগ পদ্ধতি বেছে নিন">
                  {SHARIAH_MODES.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setSelectedMode(mode.id)}
                      aria-pressed={selectedMode === mode.id}
                      className={`w-full min-h-14 flex items-center justify-between gap-3 px-4 py-2 rounded-md text-left transition-colors duration-200 cursor-pointer ${
                        selectedMode === mode.id
                          ? "bg-acs-emerald-800 text-white"
                          : "text-acs-emerald-950 hover:bg-acs-emerald-50"
                      }`}
                    >
                      <span>{mode.choice}</span>
                      <ArrowRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:pl-8 pt-6" aria-live="polite">
                <div className="mb-5">
                  <h3 className="text-3xl text-acs-emerald-950">{activeModeData.exampleTitle}</h3>
                  <p className="mt-1 text-acs-gold-800 font-semibold">{activeModeData.name}</p>
                </div>
                <div className="grid md:grid-cols-[minmax(0,1fr)_230px]">
                  <div className="md:pr-6">
                    <p className="text-lg text-slate-800 leading-relaxed">{activeModeData.example}</p>
                    <div
                      className="mt-7 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.5fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3 rounded-lg border border-acs-emerald-100 bg-acs-emerald-50 p-3 sm:p-4"
                      role="img"
                      aria-label={`${activeModeData.equation[0]} যোগ ${activeModeData.equation[1]} থেকে ${activeModeData.equation[2]}`}
                    >
                      <span className="min-h-12 flex items-center justify-center rounded-md border border-acs-emerald-100 bg-white px-1 sm:px-3 text-center text-base leading-tight text-acs-emerald-800 font-semibold">{activeModeData.equation[0]}</span>
                      <span className="text-xl sm:text-2xl text-acs-gold-800 text-center" aria-hidden="true">+</span>
                      <span className="min-h-12 flex items-center justify-center rounded-md border border-acs-emerald-100 bg-white px-1 sm:px-3 text-center text-base leading-tight text-acs-emerald-800 font-semibold">{activeModeData.equation[1]}</span>
                      <span className="text-xl sm:text-2xl text-acs-gold-800 text-center rotate-90 sm:rotate-0" aria-hidden="true">→</span>
                      <span className="min-h-12 flex items-center justify-center rounded-md border border-acs-emerald-100 bg-white px-1 sm:px-3 text-center text-base leading-tight text-acs-emerald-800 font-semibold">{activeModeData.equation[2]}</span>
                    </div>
                  </div>
                  <div className="mt-6 md:mt-0 border-t md:border-t-0 md:border-l border-acs-emerald-100 pt-5 md:pt-0 md:pl-6">
                    <h4 className="text-lg text-acs-emerald-950">যে নিয়মটি জানা দরকার</h4>
                    <p className="mt-2 text-slate-700 leading-relaxed">{activeModeData.rule}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="calculator" className="scroll-mt-20 py-16 lg:py-24 bg-acs-paper border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h2 className="text-heading-h2 text-acs-emerald-950">
                মাসে কত টাকা জমা দেবেন?
              </h2>
              <p className="mt-2 text-slate-700">
                শেয়ার সংখ্যা বদলে আপনার জমার হিসাব দেখুন।
              </p>
            </div>

            <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] rounded-xl border border-acs-emerald-100 bg-white overflow-hidden">
              <div className="p-6 sm:p-8 lg:p-10 flex flex-col">
                <h3 className="text-2xl sm:text-3xl text-acs-emerald-950">কতটি শেয়ার নেবেন?</h3>
                <p className="mt-1 text-slate-700">১টি শেয়ারে মাসে ৳১,০০০ জমা দিতে হয়।</p>

                <div className="flex items-center gap-3 sm:gap-4 mt-8">
                  <button
                    type="button"
                    onClick={() => setShares((current) => Math.max(1, current - 1))}
                    disabled={shares <= 1}
                    aria-label="একটি শেয়ার কমান"
                    className="w-12 h-12 flex items-center justify-center rounded-md border border-acs-emerald-100 bg-acs-emerald-50 text-acs-emerald-800 hover:bg-acs-emerald-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Minus className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <input
                    id="share-count"
                    type="number"
                    min="1"
                    value={shares}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setShares(isNaN(val) || val < 1 ? 1 : val);
                    }}
                    aria-label="শেয়ার সংখ্যা"
                    className="w-24 text-center text-3xl sm:text-4xl font-bold text-acs-emerald-950 font-body border border-slate-200 rounded-lg py-1 px-2 focus:outline-none focus:ring-2 focus:ring-acs-gold-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShares((current) => current + 1)}
                    aria-label="একটি শেয়ার বাড়ান"
                    className="w-12 h-12 flex items-center justify-center rounded-md border border-acs-emerald-100 bg-acs-emerald-50 text-acs-emerald-800 hover:bg-acs-emerald-100 transition-colors"
                  >
                    <Plus className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <span className="text-slate-700">টি শেয়ার</span>
                </div>

                {/* Quick Select Preset Chips */}
                <div className="flex flex-wrap items-center gap-2 mt-5">
                  <span className="text-xs font-semibold text-slate-500 mr-1">দ্রুত নির্বাচন:</span>
                  {[1, 5, 10, 20, 50, 100].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setShares(num)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        shares === num
                          ? "bg-acs-emerald-800 text-white"
                          : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {toBengaliNumerals(num)} শেয়ার
                    </button>
                  ))}
                </div>

                <p className="mt-8 pt-5 border-t border-acs-emerald-100 text-slate-700 lg:mt-auto">
                  প্রতি মাসের ১–১০ তারিখে টাকা জমা দিন।
                </p>
              </div>

              <div className="p-6 sm:p-8 lg:p-10 bg-acs-emerald-950 text-white" aria-live="polite">
                <div>
                  <span className="text-slate-200">মাসে জমা দেবেন</span>
                  <strong className="block mt-1 text-4xl sm:text-5xl font-bold leading-tight">
                    {formatBDT(monthlyCommitment)}
                  </strong>
                </div>

                <div className="flex items-center justify-between gap-4 mt-6 pt-5 border-t border-white/20">
                  <span className="text-slate-200">১ বছরে মোট জমা</span>
                  <strong className="text-xl sm:text-2xl font-bold whitespace-nowrap">{formatBDT(yearlyAccumulation)}</strong>
                </div>

                <div className="mt-7 p-4 sm:p-5 rounded-lg border border-white/25 bg-white/5">
                  <span className="text-slate-100">লাভের ভাগ: একটি উদাহরণ</span>
                  <strong className="block mt-1 text-2xl sm:text-3xl font-bold text-acs-gold-400">
                    প্রায় {formatBDT(estimatedAnnualReturn)}
                  </strong>
                  <p className="mt-2 text-slate-200">
                    লাভের ৬০% সদস্যদের জন্য এবং ৪০% প্রতিষ্ঠানের
                  </p>
                </div>

                <p className="mt-4 text-slate-200">
                  আসল লাভ বা লোকসান অনুযায়ী এই অঙ্ক বদলাবে।
                </p>
                <Link
                  href="/apply"
                  className="inline-flex min-h-12 items-center justify-center gap-2 mt-6 px-5 rounded-md bg-acs-gold-400 text-acs-emerald-950 font-semibold hover:bg-acs-gold-500 transition-colors"
                >
                  সদস্য হতে আবেদন করুন
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="qard" className="scroll-mt-20 py-16 lg:py-20 bg-acs-paper border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-[1.07fr_0.93fr] rounded-xl overflow-hidden border border-acs-emerald-100">
              <div className="bg-acs-emerald-950 text-white p-7 sm:p-10 lg:p-12 flex flex-col">
                <h2 className="text-heading-h2 text-white">
                  কর্জে হাসানাহ
                </h2>
                <p className="mt-3 text-lg text-slate-200 leading-relaxed max-w-md">
                  সদস্যদের জরুরি প্রয়োজনে সুদমুক্ত সহায়তার পরিকল্পনা।
                </p>
                <Link
                  href="/apply"
                  className="inline-flex min-h-12 items-center justify-center gap-2 self-start mt-8 px-5 rounded-md bg-acs-gold-400 text-acs-emerald-950 font-semibold hover:bg-acs-gold-500 transition-colors"
                >
                  সদস্য হতে আবেদন করুন
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </Link>
                <div className="flex items-baseline gap-3 mt-12 lg:mt-auto lg:pt-10">
                  <strong className="text-6xl sm:text-7xl font-bold leading-none text-acs-gold-400">০%</strong>
                  <span className="text-lg text-white">সুদ</span>
                </div>
              </div>

              <div className="bg-acs-emerald-50 p-7 sm:p-10 lg:p-12">
                <h3 className="text-2xl text-acs-emerald-950">যে শর্তগুলো জানা দরকার</h3>
                <dl className="mt-5 border-t border-acs-emerald-100">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4 border-b border-acs-emerald-100">
                    <dt className="text-slate-700">সদস্যপদ</dt>
                    <dd className="font-semibold text-acs-emerald-800">নিয়মিত ১ বছর</dd>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4 border-b border-acs-emerald-100">
                    <dt className="text-slate-700">তহবিল ব্যবহারের সীমা</dt>
                    <dd className="font-semibold text-acs-emerald-800">সর্বোচ্চ ৫০%</dd>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4 border-b border-acs-emerald-100">
                    <dt className="text-slate-700">অতিরিক্ত সার্ভিস ফি</dt>
                    <dd className="font-semibold text-acs-emerald-800">নেই</dd>
                  </div>
                </dl>
                <p className="mt-5 text-slate-700 leading-relaxed">
                  সুবিধাটি পরিকল্পনাধীন। ৫০% সীমা প্রতিষ্ঠানের মোট তহবিলের জন্য।
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="scroll-mt-20 py-16 lg:py-24 bg-white border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
              <h2 className="text-heading-h2 font-extrabold text-acs-slate-900 tracking-tight leading-snug">
                আমাদের কথা ও নেতৃত্ব
              </h2>
              <p className="mt-2 text-slate-600 text-base sm:text-lg">
                সুদমুক্ত অর্থনীতি ও পারস্পরিক সহযোগিতার অঙ্গীকার
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-acs-paper p-6 sm:p-10 shadow-xs">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-acs-emerald-50 border border-acs-emerald-100 flex items-center justify-center flex-shrink-0 text-acs-emerald-800 shadow-xs">
                  <User className="w-12 h-12 stroke-[1.5]" aria-hidden="true" />
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <Quote className="w-6 h-6 text-acs-gold-600 mb-3 mx-auto sm:mx-0 stroke-[1.75]" aria-hidden="true" />
                  
                  <blockquote className="text-base sm:text-lg text-slate-800 leading-relaxed font-normal">
                    &quot;সুদমুক্ত সমাজ গঠন ও হালাল উপার্জনে প্রতিটি মানুষের কষ্টার্জিত সঞ্চয়কে নিরাপদ রাখাই আল-ইফাদার মূল লক্ষ্য। আমরা বিশ্বাস করি, আমানতদারি ও সহযোগিতাই একটি আত্মনির্ভরশীল অর্থনীতির ভিত্তি।&quot;
                  </blockquote>

                  <div className="mt-6 pt-5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h3 className="text-xl sm:text-2xl font-bold text-acs-emerald-950 leading-snug">
                        মুহাম্মাদ সামিউল
                      </h3>
                      <p className="text-sm sm:text-base text-slate-600 font-medium mt-0.5">
                        প্রতিষ্ঠাতা ও সভাপতি, আল-ইফাদা কো-অপারেটিভ সেভিংস
                      </p>
                    </div>

                    <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-acs-emerald-800 bg-acs-emerald-100/70 px-3 py-1.5 rounded-full self-center sm:self-auto">
                      <ShieldCheck className="w-4 h-4 stroke-[2]" aria-hidden="true" />
                      <span>শরীয়াহ পরিচালনা পরিষদ</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
