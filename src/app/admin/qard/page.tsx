import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toBengaliNumerals } from "@/lib/utils";
import { qardOptions } from "@/lib/qard";

const dateFormat = new Intl.DateTimeFormat("bn-BD", { dateStyle: "long", timeZone: "Asia/Dhaka" });
const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const pageSize = 25;

export default async function AdminQardPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const admin = await getAuthenticatedUser();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN" || admin.status !== "ACTIVE") redirect("/admin");

  const requestedPage = Number((await searchParams).page);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10_000 ? requestedPage : 1;
  const applications = await prisma.qardApplication.findMany({
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize + 1,
    include: { applicant: { select: { fullName: true, memberId: true } } },
  }).catch((error: unknown) => {
    if (!qardOptions().open && typeof error === "object" && error !== null && "code" in error && error.code === "P2021") return [];
    throw error;
  });

  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-8">
      <Link href="/admin" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-acs-emerald-800 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> অ্যাডমিন প্যানেলে ফিরুন
      </Link>
      <h1 className="text-2xl text-acs-emerald-950 sm:text-3xl">সুদমুক্ত ঋণের আবেদন</h1>
      {applications.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-4 text-slate-700">এই পাতায় কোনো আবেদন নেই।</p>
      ) : (
        <ul className="space-y-3">
          {applications.slice(0, pageSize).map((application) => (
            <li key={application.id} className="rounded-xl border border-slate-200 bg-white px-4">
              <details>
                <summary className="min-h-11 cursor-pointer break-words py-3 font-semibold text-acs-emerald-950">
                  {application.applicant.fullName} ({application.applicant.memberId}) ৳{amountFormat.format(application.amountPoisha / 100)}
                </summary>
                <dl className="divide-y divide-slate-100 border-t border-slate-200 pb-3 text-sm">
                  {[
                    ["আবেদনের তারিখ", dateFormat.format(application.submittedAt)],
                    ["ফেরতের সময়", `${toBengaliNumerals(application.repaymentMonths)} মাস`],
                    ["ঋণের কারণ", application.reason],
                    ["সংক্ষিপ্ত বিবরণ", application.note],
                    ["জামিনদার", application.guarantorName],
                    ["জামিনদারের মোবাইল", application.guarantorPhone],
                  ].map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-2 py-2.5">
                      <dt className="text-slate-600">{label}</dt>
                      <dd className="whitespace-pre-wrap break-words">{value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || applications.length > pageSize) && (
        <nav aria-label="আবেদনের পাতা" className="flex flex-wrap gap-4 text-sm text-acs-emerald-800">
          {page > 1 && <Link className="inline-flex min-h-11 items-center hover:underline" href={`?page=${page - 1}`}>আগের পাতা</Link>}
          {applications.length > pageSize && page < 10_000 && <Link className="inline-flex min-h-11 items-center hover:underline" href={`?page=${page + 1}`}>পরের পাতা</Link>}
        </nav>
      )}
    </main>
  );
}
