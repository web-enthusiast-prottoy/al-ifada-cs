import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getVerificationReason, getVerificationStatus, verificationLabels } from "@/lib/member-verification";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "../admin-session";
import { ReviewForm } from "./review-form";

const date = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const birthDate = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const number = new Intl.NumberFormat("bn-BD");
const pageSize = 25;
const filters = [
  { id: "open", label: "চলতি আবেদন" },
  { id: "approved", label: "অনুমোদিত" },
  { id: "rejected", label: "প্রত্যাখ্যাত" },
] as const;

function formatBirthDate(value: string | null) {
  const parsed = value && new Date(`${value}T00:00:00Z`);
  return parsed && Number.isFinite(parsed.getTime()) ? birthDate.format(parsed) : "দেওয়া হয়নি";
}

function pageLink(status: string, query: string, page?: number) {
  const params = new URLSearchParams({ status });
  if (query) params.set("q", query);
  if (page && page > 1) params.set("page", String(page));
  return `?${params}`;
}

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const admin = await getAdminSession();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN" || admin.status !== "ACTIVE") redirect("/admin");

  const approvalEnabled = process.env.ACS_ASSISTED_VERIFICATION_ENABLED === "true";
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 120).replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09E6)) : "";
  const status = params.status === "approved" || params.status === "rejected" ? params.status : "open";
  const where: Prisma.UserWhereInput = {
    role: "MEMBER",
    AND: [
      status === "open" ? {
        status: "PENDING",
        OR: [{ memberVerification: null }, { memberVerification: { status: { in: ["IN_REVIEW", "CHANGES_REQUIRED"] } } }],
      } : { memberVerification: { status: status === "approved" ? "APPROVED" : "REJECTED" } },
      ...(query ? [{
        OR: [
          { memberId: { contains: query, mode: "insensitive" as const } },
          { fullName: { contains: query, mode: "insensitive" as const } },
          { phone: { contains: query } },
          { memberVerification: { id: query } },
        ],
      }] : []),
    ],
  };

  const count = await prisma.user.count({ where });
  const lastPage = Math.max(1, Math.ceil(count / pageSize));
  const requested = Number(params.page);
  const page = Number.isSafeInteger(requested) ? Math.max(1, Math.min(requested, lastPage)) : 1;
  const applications = await prisma.user.findMany({
    where,
    skip: (page - 1) * pageSize,
    take: pageSize,
    orderBy: [{ joinedDate: status === "open" ? "asc" : "desc" }, { id: "asc" }],
    select: {
      id: true, memberId: true, fullName: true, dateOfBirth: true, phone: true,
      status: true, joinedDate: true, updatedAt: true,
      memberVerification: { include: { reviewedBy: { select: { fullName: true } } } },
    },
  });

  return (
    <main className="mx-auto w-full max-w-[1248px] space-y-5 px-4 py-6 sm:px-6 lg:px-9">
      <header>
        <h1 className="text-3xl text-acs-emerald-950">সদস্য যাচাই</h1>
        <p className="mt-1 text-sm text-slate-700">কার্যালয়ে পরিচয় যাচাইয়ের পর সদস্যপদের সিদ্ধান্ত সংরক্ষণ করুন।</p>
      </header>
      {!approvalEnabled && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          কার্যালয়ের অনুমোদিত পরিচয় যাচাই প্রক্রিয়া চালু হলে সদস্যপদ সক্রিয় করা যাবে।
        </p>
      )}
      <nav aria-label="যাচাইয়ের অবস্থা" className="flex flex-wrap gap-2">
        {filters.map(({ id, label }) => (
          <Link key={id} href={pageLink(id, query)} aria-current={id === status ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 aria-[current=page]:border-acs-emerald-200 aria-[current=page]:bg-acs-emerald-50 aria-[current=page]:font-semibold">
            {label}
          </Link>
        ))}
      </nav>
      <form action="/admin/members" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="status" value={status} />
        <div className="min-w-48 flex-1 sm:max-w-md">
          <Input id="verification-search" name="q" label="সদস্য খুঁজুন" defaultValue={query} maxLength={120}
            placeholder="নাম, সদস্য আইডি, ফোন বা যাচাই নম্বর" />
        </div>
        <Button type="submit" variant="outline">খুঁজুন</Button>
      </form>
      {!applications.length ? <p className="text-sm text-slate-700">কোনো আবেদন পাওয়া যায়নি।</p> : (
        <ul className="grid items-start gap-4 lg:grid-cols-2">
          {applications.map((member) => {
            const verification = member.memberVerification;
            const verificationStatus = getVerificationStatus(verification?.status);
            const reason = getVerificationReason(verification?.reasonCode);
            const memberRevision = member.updatedAt.toISOString();
            const revision = verification?.updatedAt.toISOString() ?? null;
            return (
              <li key={member.id} className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="break-words text-xl text-acs-emerald-950">{member.fullName}</h2>
                    <p className="break-all text-sm text-slate-700">{member.memberId}</p>
                  </div>
                  <span className="rounded-md bg-acs-emerald-50 px-2 py-1 text-sm text-acs-emerald-900">
                    {verificationLabels[verificationStatus]}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div><dt className="text-slate-600">মোবাইল</dt><dd className="break-all text-slate-900">{member.phone}</dd></div>
                  <div><dt className="text-slate-600">জন্মতারিখ</dt><dd className="text-slate-900">
                    {formatBirthDate(member.dateOfBirth)}
                  </dd></div>
                  <div><dt className="text-slate-600">আবেদন</dt><dd className="text-slate-900">{date.format(member.joinedDate)}</dd></div>
                  {verification && <div><dt className="text-slate-600">সর্বশেষ পর্যালোচনা</dt><dd className="text-slate-900">
                    {date.format(verification.updatedAt)} · {verification.reviewedBy.fullName}
                  </dd></div>}
                  {verification && <div className="col-span-2"><dt className="text-slate-600">যাচাই নম্বর</dt>
                    <dd className="break-all text-slate-900">{verification.id}</dd></div>}
                </dl>
                {reason && <p className="text-sm text-slate-800">{reason}</p>}
                {member.status === "PENDING" && (
                  <ReviewForm key={`${memberRevision}:${revision}`} memberId={member.id} memberRevision={memberRevision}
                    revision={revision} inReview={verificationStatus === "IN_REVIEW"} reopen={verification !== null}
                    approvalEnabled={approvalEnabled} />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {lastPage > 1 && (
        <nav aria-label="সদস্য যাচাইয়ের পাতা" className="flex flex-wrap items-center gap-4 text-acs-emerald-800">
          {page > 1 && <Link className="py-3" href={pageLink(status, query, page - 1)}>আগের পাতা</Link>}
          <span>{number.format(page)} / {number.format(lastPage)}</span>
          {page < lastPage && <Link className="py-3" href={pageLink(status, query, page + 1)}>পরের পাতা</Link>}
        </nav>
      )}
    </main>
  );
}
