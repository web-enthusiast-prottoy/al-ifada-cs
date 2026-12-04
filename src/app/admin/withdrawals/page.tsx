import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { withdrawalAmount, withdrawalDate, withdrawalStatusLabels } from "@/lib/withdrawal-display";
import { getAdminSession } from "../admin-session";
import { ReviewForm } from "./review-form";

const number = new Intl.NumberFormat("bn-BD");
const pageSize = 25;

export default async function AdminWithdrawalsPage({ searchParams }: { searchParams: Promise<{ page?: string; view?: string }> }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN" || admin.status !== "ACTIVE") redirect("/admin");

  const params = await searchParams;
  const history = params.view === "history";
  const requested = Number(params.page);
  const where = { status: { in: history ? ["SETTLED", "REJECTED"] : ["PENDING", "REVIEWED", "APPROVED"] } };
  const count = await prisma.withdrawalRequest.count({ where });
  const lastPage = Math.max(1, Math.ceil(count / pageSize));
  const page = Number.isSafeInteger(requested) ? Math.max(1, Math.min(requested, lastPage)) : 1;
  const requests = await prisma.withdrawalRequest.findMany({
    where,
    orderBy: history ? [{ submittedAt: "desc" }, { id: "desc" }] : [{ status: "asc" }, { submittedAt: "asc" }, { id: "asc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: { member: { select: { fullName: true, memberId: true } } },
  });

  return (
    <main className="mx-auto w-full max-w-[1248px] space-y-5 px-4 py-6 sm:px-6 lg:px-9">
      <h1 className="text-3xl text-acs-emerald-950">উত্তোলনের আবেদন</h1>
      <nav aria-label="উত্তোলনের আবেদন" className="flex flex-wrap gap-2 text-sm font-semibold text-acs-emerald-800">
        <Link href="/admin/withdrawals" aria-current={!history ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-lg border px-4 ${history ? "border-slate-200" : "border-acs-emerald-800 bg-acs-emerald-50"}`}>
          চলমান আবেদন
        </Link>
        <Link href="?view=history" aria-current={history ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-lg border px-4 ${history ? "border-acs-emerald-800 bg-acs-emerald-50" : "border-slate-200"}`}>
          নিষ্পত্তির ইতিহাস
        </Link>
      </nav>
      {!requests.length ? <p className="text-slate-600">{history ? "এখনও কোনো আবেদন নিষ্পত্তি হয়নি।" : "চলমান কোনো আবেদন নেই।"}</p> : (
        <ul className="grid items-start gap-4 lg:grid-cols-2">
          {requests.map((request) => (
            <li key={request.id} className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words text-xl text-acs-emerald-950">{request.member.fullName}</h2>
                  <p className="break-all text-sm text-slate-600">{request.member.memberId}</p>
                </div>
                <p className="font-semibold text-acs-emerald-800">{withdrawalAmount(request.amountPoisha)}</p>
              </div>
              <p className="text-sm text-slate-600">{withdrawalDate(request.submittedAt)} · {withdrawalStatusLabels[request.status]}</p>
              {request.reviewNote && <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{request.reviewNote}</p>}
              {request.payoutReference && request.settledAt && (
                <p className="break-words text-sm text-slate-600">লেনদেন নম্বর {request.payoutReference} · {withdrawalDate(request.settledAt)}</p>
              )}
              {!history && <ReviewForm key={request.status} id={request.id} approved={request.status === "APPROVED"} />}
            </li>
          ))}
        </ul>
      )}
      {lastPage > 1 && (
        <nav aria-label="আবেদনের পাতা" className="flex flex-wrap items-center gap-4 text-acs-emerald-800">
          {page > 1 && <Link className="py-3" href={`?page=${page - 1}${history ? "&view=history" : ""}`}>আগের পাতা</Link>}
          <span>{number.format(page)} / {number.format(lastPage)}</span>
          {page < lastPage && <Link className="py-3" href={`?page=${page + 1}${history ? "&view=history" : ""}`}>পরের পাতা</Link>}
        </nav>
      )}
    </main>
  );
}
