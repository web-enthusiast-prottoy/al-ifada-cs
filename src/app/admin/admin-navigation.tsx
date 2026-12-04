"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, ChartNoAxesCombined, ChevronDown, HandCoins, LayoutDashboard, LogOut, Megaphone, Menu, ReceiptText, SlidersHorizontal, UserRound, UserRoundCheck } from "lucide-react";

const sections = [
  { href: "/admin", label: "ড্যাশবোর্ড", Icon: LayoutDashboard },
  { href: "/admin?view=payments", label: "কিস্তি", Icon: ReceiptText },
  { href: "/admin/members", label: "সদস্য যাচাই", Icon: UserRoundCheck, adminOnly: true },
  { href: "/admin?view=profit", label: "লভ্যাংশ", Icon: ChartNoAxesCombined, adminOnly: true },
  { href: "/admin/qard", label: "কর্জ আবেদন", Icon: HandCoins, adminOnly: true },
  { href: "/admin/notices", label: "নোটিশ", Icon: Megaphone, adminOnly: true },
  { href: "/admin/withdrawals", label: "উত্তোলন", Icon: ArrowUpRight, adminOnly: true },
  { href: "/admin/settings", label: "সেটিংস", Icon: SlidersHorizontal, adminOnly: true },
];

const menuPanel = "absolute right-0 top-full z-20 mt-2 min-w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm";
const menuTrigger = "flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-2 rounded-lg border border-slate-200 px-2 text-slate-800 marker:content-none [&::-webkit-details-marker]:hidden";

function dismissMenu(event: KeyboardEvent<HTMLDetailsElement>) {
  if (event.key === "Escape" && event.currentTarget.open) {
    event.currentTarget.open = false;
    event.currentTarget.querySelector("summary")?.focus();
  }
}

export function AdminNavigation({ isAdmin }: { isAdmin: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const view = useSearchParams().get("view");
  const activeHref = pathname === "/admin" && (view === "payments" || (view === "profit" && isAdmin))
    ? `/admin?view=${view}`
    : pathname;
  const navigation = useRef<HTMLDetailsElement>(null);
  const account = useRef<HTMLDetailsElement>(null);
  const [logoutError, setLogoutError] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  function closeMenus() {
    if (navigation.current) navigation.current.open = false;
    if (account.current) account.current.open = false;
  }

  async function logout() {
    setLoggingOut(true);
    setLogoutError(false);
    try {
      const response = await fetch("/api/v1/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      closeMenus();
      router.replace("/login");
      router.refresh();
    } catch {
      setLogoutError(true);
    } finally {
      setLoggingOut(false);
    }
  }

  const links = sections.filter(({ adminOnly }) => !adminOnly || isAdmin).map(({ href, label, Icon }) => (
    <Link
      key={href}
      href={href}
      aria-current={activeHref === href ? "page" : undefined}
      onClick={closeMenus}
      className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-slate-600 hover:bg-acs-emerald-50 hover:text-acs-emerald-800 aria-[current=page]:bg-acs-emerald-50 aria-[current=page]:font-semibold aria-[current=page]:text-acs-emerald-800 xl:px-3"
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {label}
    </Link>
  ));

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-[66px] w-full max-w-[1248px] items-center justify-between gap-2 px-4 sm:min-h-[75px] sm:gap-4 sm:px-6 lg:px-9">
        <Link href="/admin" onClick={closeMenus} className="inline-flex min-h-11 shrink-0 items-center gap-2.5">
          <Image src="/brand/payment-receipt-emblem.png" width={40} height={43} alt="" priority className="h-9 w-8 object-contain sm:h-11 sm:w-10" />
          <span>
            <span className="block font-heading text-[21px] leading-tight text-acs-emerald-950 sm:text-2xl">আল-ইফাদা</span>
            <span className="block text-[13px] text-slate-600">অ্যাডমিন প্যানেল</span>
          </span>
        </Link>

        <nav aria-label="অ্যাডমিন নেভিগেশন" className="hidden items-center gap-1.5 xl:flex">{links}</nav>

        <details ref={navigation} className="relative ml-auto xl:hidden" onKeyDown={dismissMenu}>
          <summary aria-label="নেভিগেশন" className={menuTrigger} onClick={() => { if (account.current) account.current.open = false; }}>
            <Menu className="h-5 w-5" aria-hidden="true" />
          </summary>
          <nav aria-label="অ্যাডমিন নেভিগেশন" className={menuPanel}>{links}</nav>
        </details>

        <details ref={account} className="relative" onKeyDown={dismissMenu}>
          <summary aria-label="অ্যাকাউন্ট মেনু" className={menuTrigger} onClick={() => { if (navigation.current) navigation.current.open = false; }}>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-acs-emerald-50 text-acs-emerald-800">
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="hidden min-[360px]:inline">{isAdmin ? "অ্যাডমিন" : "ম্যানেজার"}</span>
            <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          </summary>
          <div className={menuPanel}>
            <Link href="/" onClick={closeMenus} className="flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 hover:bg-slate-50">মূল ওয়েবসাইট</Link>
            <button type="button" disabled={loggingOut} onClick={() => void logout()} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-red-800 hover:bg-red-50 disabled:opacity-60">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              লগআউট
            </button>
            {logoutError && <p role="alert" className="px-2 pb-2 text-xs text-red-800">লগআউট করা যায়নি। আবার চেষ্টা করুন।</p>}
          </div>
        </details>
      </div>
    </header>
  );
}
