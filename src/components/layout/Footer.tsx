import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-white text-acs-emerald-950 border-t border-acs-emerald-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <div className="max-w-xl">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/brand/bengali_cooperative_savings_emblem.png"
                alt=""
                width={56}
                height={56}
                className="w-14 h-14 object-contain flex-shrink-0"
              />
              <span className="font-heading text-xl leading-tight">আল-ইফাদা কো-অপারেটিভ সেভিংস</span>
            </Link>
            <p className="mt-4 font-heading text-2xl text-acs-emerald-800">সঞ্চয়, সহযোগিতা ও সমৃদ্ধি</p>
            <p className="mt-3 text-slate-700 leading-relaxed">
              একটি সম্পূর্ণ শরীয়াহভিত্তিক, সুদমুক্ত এবং সেবামূলক সমবায় আর্থিক প্রতিষ্ঠান। সমাজের প্রতিটি স্তরে হালাল অর্থনীতি ও কর্জে হাসানাহর প্রসারে আমরা নিবেদিত।
            </p>
          </div>

          <div className="flex flex-col gap-5 md:items-end">
            <nav aria-label="ফুটার নেভিগেশন" className="flex flex-wrap gap-x-6 gap-y-2 text-slate-700">
              <Link href="/#charter" className="inline-flex min-h-11 items-center hover:text-acs-emerald-800 transition-colors">মূলনীতি</Link>
              <Link href="/#funds" className="inline-flex min-h-11 items-center hover:text-acs-emerald-800 transition-colors">সঞ্চয়ের মাধ্যম</Link>
              <Link href="/#about" className="inline-flex min-h-11 items-center hover:text-acs-emerald-800 transition-colors">আমাদের কথা</Link>
              <Link href="/login" className="inline-flex min-h-11 items-center hover:text-acs-emerald-800 transition-colors">লগইন</Link>
            </nav>
            <Link
              href="/apply"
              className="inline-flex min-h-12 items-center justify-center gap-2 self-start md:self-end rounded-md bg-acs-emerald-800 px-5 text-white font-semibold hover:bg-acs-emerald-700 transition-colors"
            >
              সদস্য হতে আবেদন করুন
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-10 pt-5 border-t border-acs-emerald-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-slate-600">
          <p>© ২০২৬ আল-ইফাদা কো-অপারেটিভ সেভিংস</p>
          <address className="not-italic">প্রধান কার্যালয়: বাংলাদেশ</address>
        </div>
      </div>
    </footer>
  );
}
