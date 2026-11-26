import { redirect } from "next/navigation";
import { Megaphone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "../admin-session";
import { NoticeForm } from "./notice-form";

const dateFormat = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

export default async function AdminNoticesPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN" || admin.status !== "ACTIVE") redirect("/admin");

  const notices = await prisma.memberNotice.findMany({
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: 30,
  });

  return (
    <main className="mx-auto w-full max-w-[1248px] space-y-5 px-4 py-6 sm:px-6 sm:py-9 lg:px-9">
      <h1 className="text-[29px] leading-tight text-acs-emerald-950 sm:text-4xl">নোটিশ</h1>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <NoticeForm />
        <section className="rounded-xl border border-slate-200 bg-white px-4 sm:px-6" aria-labelledby="published-notices">
          <h2 id="published-notices" className="border-b border-slate-200 py-4 text-xl text-acs-emerald-950">সম্প্রতি প্রকাশিত</h2>
          {notices.length === 0 ? <p className="py-5 text-slate-600">এখনও কোনো নোটিশ প্রকাশ করা হয়নি।</p> : (
            <ul className="divide-y divide-slate-100">
              {notices.map((notice) => (
                <li key={notice.id} className="flex gap-3 py-4">
                  <Megaphone aria-hidden="true" strokeWidth={1.7} className="mt-1 h-5 w-5 shrink-0 text-acs-emerald-800" />
                  <div className="min-w-0">
                    <h3 className="break-words text-lg font-semibold text-acs-emerald-950">{notice.title}</h3>
                    <time className="text-sm text-slate-600" dateTime={notice.publishedAt.toISOString()}>{dateFormat.format(notice.publishedAt)}</time>
                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{notice.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
