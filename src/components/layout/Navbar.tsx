"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X, ArrowRight, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/Button";

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
      {/* Main Navigation Bar */}
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between">
          {/* Logo & Brand Name (Compact 2-Line Brandmark) */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 flex-shrink-0">
              <Image
                src="/brand/bengali_cooperative_savings_emblem.png"
                alt="আল-ইফাদা কো-অপারেটিভ সেভিংস লোগো"
                fill
                sizes="(max-width: 640px) 44px, 48px"
                className="object-contain drop-shadow-sm"
                priority
              />
            </div>
            <div className="flex flex-col justify-center font-heading" style={{ lineHeight: 1 }}>
              <span
                className="text-[1rem] font-bold text-acs-emerald-950 group-hover:text-acs-emerald-800 transition-colors"
                style={{ lineHeight: 1 }}
              >
                আল - ইফাদা
              </span>
              <span
                className="text-[1rem] font-bold text-acs-emerald-950 group-hover:text-acs-emerald-800 transition-colors"
                style={{ lineHeight: 1 }}
              >
                কো-অপারেটিভ সেভিংস
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden xl:flex items-center gap-6 text-[1rem] font-medium text-slate-700">
            <Link href="#charter" className="hover:text-acs-emerald-800 transition-colors py-1">
              মূলনীতি ও লক্ষ্য
            </Link>
            <Link href="#funds" className="hover:text-acs-emerald-800 transition-colors py-1">
              তহবিল ও মডেল
            </Link>
            <Link href="#modes" className="hover:text-acs-emerald-800 transition-colors py-1">
              বিনিয়োগ মাধ্যম
            </Link>
            <Link href="#calculator" className="hover:text-acs-emerald-800 transition-colors py-1">
              মুনাফা ক্যালকুলেটর
            </Link>
            <Link href="#qard" className="hover:text-acs-emerald-800 transition-colors py-1">
              কর্জে হাসানাহ
            </Link>
            <Link href="#about" className="hover:text-acs-emerald-800 transition-colors py-1">
              আমাদের কথা
            </Link>
          </div>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-3">
            <Link href="/login">
              <Button variant="outline" size="sm" className="font-semibold">
                লগইন
              </Button>
            </Link>
            <Link href="/apply">
              <Button variant="primary" size="sm" className="gap-1.5 font-semibold">
                <span>সদস্য আবেদন</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="xl:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-slate-700 hover:text-acs-emerald-800 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-acs-gold-500 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label={isOpen ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id="mobile-navigation"
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeInOut" }}
            className="xl:hidden overflow-hidden"
          >
          <div className="mt-3 pt-3 border-t border-slate-200 flex flex-col gap-2 pb-2 max-h-[calc(100dvh-5rem)] overflow-y-auto">
            <Link
              href="#charter"
              onClick={() => setIsOpen(false)}
              className="px-3 min-h-11 flex items-center rounded-md text-base font-medium text-slate-700 hover:bg-acs-emerald-50 hover:text-acs-emerald-800"
            >
              মূলনীতি ও লক্ষ্য
            </Link>
            <Link
              href="#funds"
              onClick={() => setIsOpen(false)}
              className="px-3 min-h-11 flex items-center rounded-md text-base font-medium text-slate-700 hover:bg-acs-emerald-50 hover:text-acs-emerald-800"
            >
              তহবিল ও মডেল
            </Link>
            <Link
              href="#modes"
              onClick={() => setIsOpen(false)}
              className="px-3 min-h-11 flex items-center rounded-md text-base font-medium text-slate-700 hover:bg-acs-emerald-50 hover:text-acs-emerald-800"
            >
              বিনিয়োগ মাধ্যম
            </Link>
            <Link
              href="#calculator"
              onClick={() => setIsOpen(false)}
              className="px-3 min-h-11 flex items-center rounded-md text-base font-medium text-slate-700 hover:bg-acs-emerald-50 hover:text-acs-emerald-800"
            >
              মুনাফা ক্যালকুলেটর
            </Link>
            <Link
              href="#qard"
              onClick={() => setIsOpen(false)}
              className="px-3 min-h-11 flex items-center rounded-md text-base font-medium text-slate-700 hover:bg-acs-emerald-50 hover:text-acs-emerald-800"
            >
              কর্জে হাসানাহ
            </Link>
            <Link
              href="#about"
              onClick={() => setIsOpen(false)}
              className="px-3 min-h-11 flex items-center rounded-md text-base font-medium text-slate-700 hover:bg-acs-emerald-50 hover:text-acs-emerald-800"
            >
              আমাদের কথা
            </Link>

            <div className="pt-2 flex flex-col gap-2">
              <Link href="/login" onClick={() => setIsOpen(false)}>
                <Button variant="outline" className="w-full">
                  লগইন
                </Button>
              </Link>
              <Link href="/apply" onClick={() => setIsOpen(false)}>
                <Button variant="primary" className="w-full">
                  সদস্য হওয়ার আবেদন করুন
                </Button>
              </Link>
            </div>
          </div>
          </motion.div>
        )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
