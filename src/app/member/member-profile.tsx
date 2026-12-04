"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight, CalendarDays, Check, CircleUserRound, IdCard, KeyRound, LockKeyhole,
  Save, ShieldCheck, UserRound, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { awaitingVerification, type VerificationResponse } from "@/lib/member-verification";
import { useMemberResource } from "./use-member-resource";

type Details = { fullName: string; dateOfBirth: string | null };

export function VerificationNotice({ onOpen }: { onOpen: () => void }) {
  return (
    <section aria-labelledby="member-verification-heading" className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5 print:hidden">
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-900">
          <IdCard className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="member-verification-heading" className="text-lg leading-snug text-acs-emerald-950">সদস্যপদ যাচাই</h2>
          <p className="mt-1 text-sm leading-relaxed text-amber-950">সদস্যপদ সক্রিয় করার পর কিস্তি জমা দিতে পারবেন। যাচাইয়ের অবস্থা প্রোফাইলে দেখুন।</p>
        </div>
      </div>
      <Button type="button" onClick={onOpen} variant="outline" className="w-full gap-2 bg-white sm:w-auto">
        যাচাইয়ের তথ্য দেখুন <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </section>
  );
}

export function MemberProfile({
  member, accountDetails, onSaveDetails, onPasswordChanged, onActivated,
}: {
  member: Details & { memberId: string; status: string };
  accountDetails: { label: string; value: string; Icon: LucideIcon }[];
  onSaveDetails: (details: Details) => void;
  onPasswordChanged: () => void;
  onActivated: () => void;
}) {
  const verification = useMemberResource<VerificationResponse>("/api/v1/member/verification", true);
  const verificationData = verification.data;
  const accountStatus = verificationData?.accountStatus ?? member.status;
  const editable = accountStatus === "PENDING";
  const heading = useRef<HTMLHeadingElement>(null);
  const [fullName, setFullName] = useState(member.fullName);
  const [dateOfBirth, setDateOfBirth] = useState(member.dateOfBirth ?? "");
  const [detailsError, setDetailsError] = useState("");
  const [detailsSaved, setDetailsSaved] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  async function saveDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDetailsError("");
    setDetailsSaved(false);
    setSavingDetails(true);
    try {
      const response = await fetch("/api/v1/member/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, dateOfBirth: dateOfBirth || null }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "পরিবর্তন সংরক্ষণ করা যায়নি।");
      onSaveDetails(result.member);
      setFullName(result.member.fullName);
      setDetailsSaved(true);
    } catch (error) {
      setDetailsError(error instanceof Error ? error.message : "পরিবর্তন সংরক্ষণ করা যায়নি।");
    } finally {
      setSavingDetails(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    const form = new FormData(event.currentTarget);
    const currentPassword = form.get("currentPassword");
    const newPassword = form.get("newPassword");
    if (newPassword !== form.get("confirmPassword")) {
      setPasswordError("নতুন পাসওয়ার্ড দুটি মিলছে না।");
      return;
    }
    setSavingPassword(true);
    try {
      const response = await fetch("/api/v1/member/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "পাসওয়ার্ড পরিবর্তন করা যায়নি।");
      onPasswordChanged();
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "পাসওয়ার্ড পরিবর্তন করা যায়নি।");
      setSavingPassword(false);
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 ref={heading} tabIndex={-1} className="flex items-center gap-3 text-2xl text-acs-emerald-950 outline-none sm:text-3xl">
          <CircleUserRound className="h-6 w-6 shrink-0 text-acs-emerald-800" aria-hidden="true" /> আমার প্রোফাইল
        </h2>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-700">
          <IdCard className="h-4 w-4 shrink-0 text-acs-emerald-800" aria-hidden="true" />
          সদস্য আইডি <strong className="break-all text-slate-900">{member.memberId}</strong>
        </p>
      </header>

      <section aria-labelledby="member-verification-status" className={`rounded-xl border p-4 sm:p-6 ${editable ? "border-amber-200 bg-amber-50" : "border-acs-emerald-100 bg-acs-emerald-50"}`}>
        <div className="flex items-start gap-3">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${editable ? "bg-amber-100 text-amber-900" : "bg-white text-acs-emerald-800"}`}>
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <h3 id="member-verification-status" className="text-xl text-acs-emerald-950" aria-live="polite">
              {verificationData?.label ?? (editable ? awaitingVerification.label : "সদস্যপদ সক্রিয়")}
            </h3>
            {verificationData?.reason && <p className="text-sm text-slate-800">{verificationData.reason}</p>}
            {editable && <p className="text-sm text-slate-700">{verificationData?.nextStep ?? awaitingVerification.nextStep}</p>}
            {verificationData?.caseReference && (
              <p className="break-all text-sm text-slate-700">যাচাই নম্বর <strong>{verificationData.caseReference}</strong></p>
            )}
          </div>
        </div>
        {verification.failed && <p role="alert" className="mt-3 text-sm text-red-800">যাচাইয়ের সর্বশেষ তথ্য লোড করা যায়নি।</p>}
        {editable && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            {verificationData?.support.phone && (
              <a href={`tel:${verificationData.support.phone}`} className="inline-flex min-h-11 items-center text-sm font-medium text-acs-emerald-900 underline">
                কার্যালয়ে ফোন করুন
              </a>
            )}
            {verificationData?.support.email && (
              <a href={`mailto:${verificationData.support.email}`} className="inline-flex min-h-11 items-center text-sm font-medium text-acs-emerald-900 underline">
                কার্যালয়ে ইমেইল করুন
              </a>
            )}
            <Button type="button" onClick={verification.reload} variant="outline" className="bg-white" isLoading={verification.loading}>
              অবস্থা হালনাগাদ করুন
            </Button>
          </div>
        )}
        {member.status === "PENDING" && accountStatus === "ACTIVE" && (
          <Button type="button" onClick={onActivated} className="mt-3">
            সদস্য ড্যাশবোর্ড খুলুন
          </Button>
        )}
        {!editable && verification.failed && (
          <Button type="button" onClick={verification.reload} variant="outline" className="mt-3">
            আবার চেষ্টা করুন
          </Button>
        )}
      </section>

      <div className="grid items-start gap-5 md:grid-cols-2">
        <section aria-labelledby="member-details-heading" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <h3 id="member-details-heading" className="flex items-center gap-2 text-xl text-acs-emerald-950">
            <UserRound className="h-5 w-5" aria-hidden="true" /> ব্যক্তিগত তথ্য
          </h3>
          {editable && <p className="mt-2 text-sm text-slate-700">সদস্যপদ সক্রিয় হওয়ার আগে আপনার নাম ও জন্মতারিখ পরিবর্তন করতে পারবেন।</p>}
          <form onSubmit={editable ? saveDetails : (event) => event.preventDefault()} className="mt-4 space-y-3">
            <Input id="profile-name" label="পুরো নাম" labelIcon={<UserRound className="h-4 w-4" />}
              autoComplete="name" required maxLength={120} value={editable ? fullName : member.fullName}
              onChange={(event) => { setFullName(event.target.value); setDetailsSaved(false); }} readOnly={!editable} className="read-only:bg-slate-50" />
            <Input id="profile-birth-date" label="জন্মতারিখ" labelIcon={<CalendarDays className="h-4 w-4" />}
              autoComplete="bday" type="date" value={editable ? dateOfBirth : member.dateOfBirth ?? ""}
              onChange={(event) => { setDateOfBirth(event.target.value); setDetailsSaved(false); }} readOnly={!editable} className="read-only:bg-slate-50" />
            {detailsError && <p role="alert" className="text-sm text-red-800">{detailsError}</p>}
            {detailsSaved && <p role="status" className="text-sm text-acs-emerald-800">ব্যক্তিগত তথ্য সংরক্ষণ হয়েছে।</p>}
            {editable && (
              <Button type="submit" isLoading={savingDetails} className="w-full gap-2 sm:w-auto">
                <Save className="h-4 w-4" aria-hidden="true" /> তথ্য সংরক্ষণ করুন
              </Button>
            )}
          </form>
        </section>

        <section aria-labelledby="member-password-heading" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <h3 id="member-password-heading" className="flex items-center gap-2 text-xl text-acs-emerald-950">
            <LockKeyhole className="h-5 w-5" aria-hidden="true" /> পাসওয়ার্ড পরিবর্তন
          </h3>
          <form onSubmit={changePassword} className="mt-4 space-y-3">
            <Input id="profile-password" label="বর্তমান পাসওয়ার্ড" labelIcon={<LockKeyhole className="h-4 w-4" />}
              name="currentPassword" type="password" autoComplete="current-password" required />
            <Input id="profile-new-password" label="নতুন পাসওয়ার্ড" labelIcon={<KeyRound className="h-4 w-4" />}
              name="newPassword" type="password" autoComplete="new-password"
              helperText="কমপক্ষে ৮টি অক্ষর দিন।" minLength={8} maxLength={72} required />
            <Input id="profile-confirm-password" label="নতুন পাসওয়ার্ড আবার লিখুন" labelIcon={<Check className="h-4 w-4" />}
              name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
            {passwordError && <p role="alert" className="text-sm text-red-800">{passwordError}</p>}
            <Button type="submit" isLoading={savingPassword} className="w-full gap-2 sm:w-auto">
              <KeyRound className="h-4 w-4" aria-hidden="true" /> পাসওয়ার্ড পরিবর্তন করুন
            </Button>
          </form>
        </section>
      </div>

      <dl className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white px-4 py-4 text-sm sm:grid-cols-4 sm:px-6">
        {accountDetails.map(({ label, value, Icon }) => (
          <div key={label} className="min-w-0">
            <dt className="flex items-center gap-2 text-slate-700">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-acs-emerald-50 text-acs-emerald-800">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>{label}</span>
            </dt>
            <dd className="mt-1 break-words pl-9 font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
