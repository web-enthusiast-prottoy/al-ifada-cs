import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatBDT, toBengaliNumerals } from "@/lib/utils";

const date = new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });
const actions: Record<string, string> = {
  PAYMENT_VERIFIED: "কিস্তি মিলেছে",
  PAYMENT_REJECTED: "কিস্তি গ্রহণ করা হয়নি",
  PAYMENT_REVERSED: "জমা সংশোধন হয়েছে",
  WITHDRAWAL_APPROVED: "উত্তোলন অনুমোদিত",
  WITHDRAWAL_REJECTED: "উত্তোলন অনুমোদিত হয়নি",
  WITHDRAWAL_SETTLED: "উত্তোলন পরিশোধ সম্পন্ন",
  PROFIT_POSTED: "মুনাফা বরাদ্দ হয়েছে",
};

export async function LedgerReconciliation() {
  const [pending, legacy, withdrawals, activity] = await Promise.all([
    prisma.payment.aggregate({ where: { status: "PENDING" }, _count: { _all: true }, _sum: { amount: true } }),
    prisma.payment.count({ where: { status: "VERIFIED", reconciledReference: null } }),
    prisma.withdrawalRequest.aggregate({ where: { status: "APPROVED" }, _count: { _all: true }, _sum: { amountPoisha: true } }),
    prisma.auditEvent.findMany({ where: { action: { in: Object.keys(actions) } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 8,
      select: { id: true, action: true, targetId: true, createdAt: true, actor: { select: { fullName: true } } } }),
  ]);

  const queues = [
    { href: "/admin?view=payments&status=PENDING", label: "মিলানোর অপেক্ষায় জমা", count: pending._count._all, amount: Number(pending._sum.amount ?? 0) },
    { href: "/admin?view=payments&status=VERIFIED", label: "স্টেটমেন্ট তথ্যবিহীন পুরোনো জমা", count: legacy },
    { href: "/admin/withdrawals", label: "পরিশোধের অপেক্ষায় উত্তোলন", count: withdrawals._count._all, amount: (withdrawals._sum.amountPoisha ?? 0) / 100 },
  ];

  return (
    <section aria-labelledby="ledger-reconciliation-heading" className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <h2 id="ledger-reconciliation-heading" className="text-xl text-acs-emerald-950 sm:text-2xl">জমা ও পরিশোধ মিলান</h2>
      <dl className="grid gap-3 sm:grid-cols-3">
        {queues.map((queue) => <div className="rounded-lg bg-slate-50 p-3" key={queue.href}>
          <dt><Link href={queue.href} className="inline-flex min-h-11 items-center font-semibold text-acs-emerald-800 underline">{queue.label}</Link></dt>
          <dd>{queue.amount !== undefined && <>{formatBDT(queue.amount)} · </>}{toBengaliNumerals(queue.count)}টি</dd>
        </div>)}
      </dl>
      {activity.length > 0 && <div>
        <h3 className="text-lg font-semibold text-acs-emerald-950">সাম্প্রতিক সিদ্ধান্ত</h3>
        <ul className="mt-1 divide-y divide-slate-100">
          {activity.map((entry) => <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-sm text-slate-700">
            <span><strong>{actions[entry.action]}</strong> · {entry.actor.fullName} · {entry.targetId.slice(0, 8).toUpperCase()}</span>
            <time dateTime={entry.createdAt.toISOString()}>{date.format(entry.createdAt)}</time>
          </li>)}
        </ul>
      </div>}
    </section>
  );
}
