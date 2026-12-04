import { redirect } from "next/navigation";
import { getAdminSession } from "../admin-session";
import { getPortalSettings } from "@/lib/portal-settings";
import { prisma } from "@/lib/prisma";
import { readReceivingAccounts, receivingAccountFields } from "@/lib/receiving-accounts";
import { ReceivingAccountReview } from "./receiving-account-review";
import { SettingsForm } from "./settings-form";

export default async function PortalSettingsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN" || admin.status !== "ACTIVE") redirect("/admin");
  const [settings, pending] = await Promise.all([
    getPortalSettings(),
    prisma.receivingAccountChange.findFirst({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      select: { id: true, proposedAccounts: true, requestedById: true, requestedBy: { select: { memberId: true } } },
    }),
  ]);
  const proposal = pending && readReceivingAccounts(pending.proposedAccounts);

  return (
    <main className="mx-auto w-full max-w-[1248px] space-y-5 px-4 py-6 sm:px-6 sm:py-9 lg:px-9">
      <h1 className="text-[29px] leading-tight text-acs-emerald-950 sm:text-4xl">সেটিংস</h1>
      {pending && proposal && (
        <section aria-labelledby="receiving-account-review" className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <h2 id="receiving-account-review" className="text-xl text-acs-emerald-950">অনুমোদনের অপেক্ষায় পেমেন্ট তথ্য</h2>
          <p className="text-sm text-slate-700">অনুরোধ করেছেন {pending.requestedBy.memberId}</p>
          <dl className="divide-y divide-slate-100">
            {receivingAccountFields.filter(([key]) => settings[key] !== proposal[key]).map(([key, label]) => (
              <div key={key} className="grid gap-1 py-2 text-sm sm:grid-cols-3 sm:gap-3">
                <dt className="font-medium text-slate-900">{label}</dt>
                <dd className="min-w-0 break-all text-slate-600">বর্তমান {settings[key] || "নেই"}</dd>
                <dd className="min-w-0 break-all text-acs-emerald-900">প্রস্তাবিত {proposal[key] || "সরানো হবে"}</dd>
              </div>
            ))}
          </dl>
          {pending.requestedById === admin.id
            ? <p className="text-sm text-slate-700">অন্য একজন অ্যাডমিন এই অনুরোধের সিদ্ধান্ত দেবেন।</p>
            : <ReceivingAccountReview id={pending.id} />}
        </section>
      )}
      <SettingsForm settings={settings} />
    </main>
  );
}
