"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Copy,
  House,
  IdCard,
  LogOut,
  ShieldCheck,
  TrendingUp,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

export const memberViews = [
  { id: "overview", label: "মূল পাতা", shortLabel: "মূল পাতা", Icon: House },
  { id: "passbook", label: "ডিজিটাল পাসবই", shortLabel: "পাসবই", Icon: BookOpen },
  { id: "payments", label: "কিস্তি ও লেনদেন", shortLabel: "কিস্তি", Icon: Wallet },
  { id: "returns", label: "মুনাফার হিসাব", shortLabel: "মুনাফা", Icon: TrendingUp },
  { id: "qard", label: "সুদমুক্ত ঋণ (কর্জ)", shortLabel: "কর্জ", Icon: ShieldCheck },
] as const;

export type MemberView = (typeof memberViews)[number]["id"];

function ProfileAvatar() {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-acs-emerald-50 text-acs-emerald-800">
      <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
    </span>
  );
}

export function MemberNavigation({
  name,
  memberId,
  profile,
  view,
  canNavigate,
  showReturns,
  onNavigate,
  onLogout,
}: {
  name: string;
  memberId: string;
  profile: { label: string; value: string }[];
  view: MemberView;
  canNavigate: boolean;
  showReturns: boolean;
  onNavigate: (view: MemberView) => void;
  onLogout: () => Promise<void>;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const profileDialog = useRef<HTMLDialogElement>(null);
  const tabs = memberViews.filter(({ id }) => id !== "returns" || showReturns);

  useEffect(() => {
    if (!profileOpen) return;
    const dismissOutside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setProfileOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [profileOpen]);

  async function copyMemberId() {
    try {
      await navigator.clipboard.writeText(memberId);
      setCopyStatus("সদস্য আইডি কপি হয়েছে।");
    } catch {
      setCopyStatus("কপি করা যায়নি। আইডি নির্বাচন করে কপি করুন।");
    }
  }

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
      setProfileOpen(false);
      trigger.current?.focus();
    }
  }

  const navigation = (mobile: boolean) => (
    <nav
      aria-label="সদস্য পোর্টাল"
      className={mobile
        ? "fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
        : "hidden min-w-0 items-center gap-0.5 lg:flex print:hidden"}
    >
      <ul className={mobile ? "flex items-stretch gap-1 px-2 py-1.5" : "flex items-center gap-0.5"}>
        {tabs.map(({ id, label, shortLabel, Icon }) => (
          <li key={id} className={mobile ? "min-w-0 flex-1" : undefined}>
            <button
              type="button"
              aria-current={view === id ? "page" : undefined}
              aria-label={label}
              onClick={() => onNavigate(id)}
              className={`flex min-h-11 items-center justify-center rounded-lg transition-colors motion-reduce:transition-none ${mobile
                ? "min-h-[52px] w-full flex-col gap-1 px-0.5 text-[13px] leading-tight"
                : "gap-1.5 whitespace-nowrap px-2 text-sm xl:px-3"} ${view === id
                ? "bg-acs-emerald-50 font-semibold text-acs-emerald-800"
                : "text-slate-600 hover:bg-acs-paper hover:text-acs-emerald-800"}`}
            >
              <Icon className={mobile ? "h-[18px] w-[18px] shrink-0" : "h-4 w-4 shrink-0"} aria-hidden="true" />
              <span>{mobile || id === "passbook" ? shortLabel : label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <>
      <header className="relative z-20 border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex min-h-[66px] max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-8 lg:min-h-[74px]">
          <Link href="/" aria-label="আল-ইফাদা মূল ওয়েবসাইট" className="flex shrink-0 items-center gap-2.5 rounded-lg">
            <Image src="/brand/payment-receipt-emblem.png" alt="" width={44} height={48} priority
              className="h-10 w-9 shrink-0 object-contain lg:h-12 lg:w-11" />
            <span className="min-w-0">
              <span className="block font-heading text-xl leading-tight text-acs-emerald-950">আল-ইফাদা</span>
              <span className="block text-xs leading-snug text-slate-600">কো-অপারেটিভ সেভিংস</span>
            </span>
          </Link>

          {canNavigate && navigation(false)}

          <div ref={menu} className="relative min-w-0 shrink-0" onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget) && !loggingOut) setProfileOpen(false);
          }}>
            <button
              ref={trigger}
              type="button"
              aria-label={`প্রোফাইল: ${name}`}
              aria-expanded={profileOpen}
              aria-controls="member-profile-menu"
              onClick={() => {
                setCopyStatus("");
                setProfileOpen((open) => !open);
              }}
              className={`flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-1.5 py-1 hover:bg-acs-emerald-50 lg:px-2 ${profileOpen ? "bg-acs-emerald-50" : "bg-white"}`}
            >
              <ProfileAvatar />
              <span className="hidden max-w-28 truncate text-sm font-semibold text-slate-900 lg:block" title={name}>{name}</span>
              <ChevronDown className="hidden h-4 w-4 shrink-0 text-acs-emerald-800 lg:block" aria-hidden="true" />
            </button>

            <div
              id="member-profile-menu"
              hidden={!profileOpen}
              className="absolute right-0 top-full mt-2 w-[min(17rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <ProfileAvatar />
                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold text-slate-900">{name}</p>
                  <p className="break-words text-sm text-slate-600">
                    সদস্য আইডি <span className="select-all font-medium">{memberId}</span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="সদস্য আইডি কপি করুন"
                  onClick={() => void copyMemberId()}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-acs-emerald-50 text-acs-emerald-800 hover:bg-acs-emerald-100"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {copyStatus && <p role="status" className="py-2 text-sm text-slate-700">{copyStatus}</p>}
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  trigger.current?.focus();
                  setProfileOpen(false);
                  profileDialog.current?.showModal();
                }}
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-slate-900 hover:bg-acs-emerald-50"
              >
                <IdCard className="h-4 w-4 shrink-0 text-acs-emerald-800" aria-hidden="true" />
                <span className="flex-1">সদস্যের তথ্য</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
              </button>
              <div className="border-t border-slate-100 pt-1">
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => void logout()}
                  className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-red-700 hover:bg-red-50 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {loggingOut ? "লগআউট হচ্ছে..." : "লগআউট"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {canNavigate && navigation(true)}

      <dialog
        ref={profileDialog}
        aria-labelledby="member-profile-heading"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-0 mx-auto mb-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-auto rounded-t-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/45 sm:m-auto sm:max-w-md sm:rounded-xl print:hidden"
      >
        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 id="member-profile-heading" className="text-xl text-acs-emerald-950">সদস্যের তথ্য</h2>
            <button
              type="button"
              aria-label="সদস্যের তথ্য বন্ধ করুন"
              onClick={() => profileDialog.current?.close()}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-acs-paper"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-200 text-sm">
            {profile.map(({ label, value }) => (
              <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-3 py-3">
                <dt className="text-slate-600">{label}</dt>
                <dd className="break-words text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </dialog>
    </>
  );
}
