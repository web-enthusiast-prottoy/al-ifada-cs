import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "../admin-session";
import { ReviewForm } from "./review-form";

const date = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const amount = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const pageSize = 25;

export default async function AdminWithdrawalsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN" || admin.status !== "ACTIVE") redirect("/admin");

  const requested = Number((await searchParams).page);
  const count = await prisma.withdrawalRequest.count();
  const lastPage = Math.max(1, Math.ceil(count / pageSize));
  const page = Number.isSafeInteger(requested) ? Math.max(1, Math.min(requested, lastPage)) : 1;
  const requests = await prisma.withdrawalRequest.findMany({
    orderBy: [{ status: "asc" }, { submittedAt: "asc" }, { id: "asc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: { member: { select: { fullName: true, memberId: true } } },
  });

  return (
    <main className="mx-auto w-full max-w-[1248px] space-y-5 px-4 py-6 sm:px-6 lg:px-9">
      <h1 className="text-3xl text-acs-emerald-950">উত্তোলনের আবেদন</h1>
      {!requests.length ? <p className="text-slate-600">এখনও কোনো আবেদন জমা হয়নি।</p> : (
        <ul className="grid items-start gap-4 lg:grid-cols-2">
          {requests.map((request) => (
            <li key={request.id} className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words text-xl text-acs-emerald-950">{request.member.fullName}</h2>
                  <p className="break-all text-sm text-slate-600">{request.member.memberId}</p>
                </div>
                <p className="font-semibold text-acs-emerald-800">৳{amount.format(request.amountPoisha / 100)}</p>
              </div>
              <p className="text-sm text-slate-600">{date.format(request.submittedAt)} · {request.status === "PENDING" ? "পর্যালোচনার অপেক্ষায়" : "পর্যালোচিত"}</p>
              {request.status === "PENDING" ? <ReviewForm id={request.id} /> :
                <p className="whitespace-pre-wrap break-words border-t border-slate-200 pt-3 text-slate-700">{request.reviewNote}</p>}
            </li>
          ))}
        </ul>
      )}
      {lastPage > 1 && (
        <nav aria-label="আবেদনের পাতা" className="flex flex-wrap items-center gap-4 text-acs-emerald-800">
          {page > 1 && <Link className="py-3" href={`?page=${page - 1}`}>আগের পাতা</Link>}
          <span>{amount.format(page)} / {amount.format(lastPage)}</span>
          {page < lastPage && <Link className="py-3" href={`?page=${page + 1}`}>পরের পাতা</Link>}
        </nav>
      )}
    </main>
  );
}
