import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toBengaliNumerals } from "@/lib/utils";
import { QardApplications } from "./qard-applications";

const monthKey = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", timeZone: "Asia/Dhaka" });
const monthLabel = new Intl.DateTimeFormat("bn-BD", { year: "numeric", month: "long", timeZone: "Asia/Dhaka" });
const pageSize = 25;

function monthNumber(date: Date) {
  const [year, month] = monthKey.format(date).split("-").map(Number);
  return year * 12 + month - 1;
}

type QardQuery = { page?: string; q?: string; reason?: string; month?: string };

export default async function AdminQardPage({ searchParams }: { searchParams: Promise<QardQuery> }) {
  const admin = await getAuthenticatedUser();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN" || admin.status !== "ACTIVE") redirect("/admin");

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 160) : "";
  const reason = typeof params.reason === "string" ? params.reason.trim().slice(0, 2000) : "";
  const month = typeof params.month === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(params.month) ? params.month : "";
  const search = q.normalize("NFKC").replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
  const requestedPage = Number(params.page);
  const [year, monthIndex] = month.split("-").map(Number);
  const where: Prisma.QardApplicationWhereInput = {
    ...(search && {
      AND: search.split(/\s+/u).map((term) => ({ applicant: { OR: [
        { fullName: { contains: term } },
        { memberId: { contains: term } },
      ] } })),
    }),
    ...(reason && { reason }),
    ...(month && { submittedAt: {
      gte: new Date(month + "-01T00:00:00+06:00"),
      lt: new Date(Date.UTC(year, monthIndex, 1) - 6 * 60 * 60 * 1000),
    } }),
  };

  const [data, reasons, oldest, newest] = await Promise.all([
    prisma.$transaction(async (tx) => {
      const count = await tx.qardApplication.count({ where });
      const pageCount = Math.max(1, Math.ceil(count / pageSize));
      const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(pageCount, requestedPage)) : 1;
      const applications = await tx.qardApplication.findMany({
        orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true, submittedAt: true, amountPoisha: true, repaymentMonths: true, reason: true,
          note: true, guarantorName: true, guarantorPhone: true,
          applicant: { select: { fullName: true, memberId: true } },
        },
      });
      return { applications, count, pageCount, page };
    }),
    prisma.qardApplication.groupBy({ by: ["reason"], orderBy: { reason: "asc" } }),
    prisma.qardApplication.findFirst({ orderBy: { submittedAt: "asc" }, select: { submittedAt: true } }),
    prisma.qardApplication.findFirst({ orderBy: { submittedAt: "desc" }, select: { submittedAt: true } }),
  ]);

  const lastMonth = newest ? monthNumber(newest.submittedAt) : 0;
  const monthOptions = Array.from({ length: oldest ? lastMonth - monthNumber(oldest.submittedAt) + 1 : 0 }, (_, index) => {
    const value = lastMonth - index;
    const date = new Date(Date.UTC(Math.floor(value / 12), value % 12, 1));
    return { value: monthKey.format(date), label: monthLabel.format(date) };
  });
  if (month && !monthOptions.some((option) => option.value === month)) {
    monthOptions.unshift({ value: month, label: monthLabel.format(new Date(month + "-01T00:00:00+06:00")) });
  }
  const reasonOptions = [...new Set([reason, ...reasons.map((item) => item.reason)])].filter(Boolean);
  const pageLink = (page: number) => "/admin/qard?" + new URLSearchParams({
    ...(q && { q }), ...(reason && { reason }), ...(month && { month }), page: String(page),
  });

  return (
    <main className="mx-auto w-full max-w-[1248px] space-y-5 px-4 py-6 sm:px-6 sm:py-9 lg:px-9">
      <h1 className="text-[29px] leading-tight text-acs-emerald-950 sm:text-4xl">কর্জ আবেদন</h1>
      <section aria-labelledby="qard-list-title" className="rounded-[14px] border border-slate-200 bg-white px-3.5 sm:px-6">
        <header className="flex min-h-[62px] items-center justify-between gap-3 border-b border-slate-200 sm:min-h-[73px]">
          <h2 id="qard-list-title" className="text-[21px] text-acs-emerald-950 sm:text-2xl">আবেদনের তালিকা</h2>
          <p className="shrink-0 text-slate-600">{toBengaliNumerals(data.count)}টি আবেদন</p>
        </header>
        <QardApplications key={JSON.stringify([q, reason, month, data.page])} filters={{ q, reason, month }}
          reasons={reasonOptions} months={monthOptions}
          applications={data.applications.map((item) => ({ ...item, submittedAt: item.submittedAt.toISOString() }))} />
        {data.pageCount > 1 && (
          <nav aria-label="আবেদনের পাতা" className="grid grid-cols-3 items-center gap-2 border-t border-slate-100 py-2 text-sm">
            {data.page > 1 && <Link className="inline-flex min-h-11 items-center font-semibold text-acs-emerald-800 hover:underline" href={pageLink(data.page - 1)}>আগের পাতা</Link>}
            <span className="col-start-2 text-center text-slate-600">{toBengaliNumerals(data.page)} / {toBengaliNumerals(data.pageCount)}</span>
            {data.page < data.pageCount && <Link className="col-start-3 inline-flex min-h-11 items-center justify-end font-semibold text-acs-emerald-800 hover:underline" href={pageLink(data.page + 1)}>পরের পাতা</Link>}
          </nav>
        )}
      </section>
    </main>
  );
}
