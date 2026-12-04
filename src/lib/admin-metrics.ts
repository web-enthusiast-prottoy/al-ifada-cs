import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const monthFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
});

export async function getAdminMetrics() {
  const currentMonth = monthFormat.format(new Date());
  const activeMember = { role: "MEMBER", status: "ACTIVE" };
  const [members, balances, pendingPaymentsCount, collected, business] = await Promise.all([
    prisma.user.groupBy({
      by: ["fundType"],
      where: activeMember,
      _count: { _all: true },
      _sum: { activeShares: true, monthlyCommitment: true },
    }),
    prisma.$queryRaw<{ total: Prisma.Decimal }[]>`
      SELECT COALESCE(SUM(latest."runningBalance"), 0) AS total
      FROM (
        SELECT DISTINCT ON (entry."memberId") entry."runningBalance"
        FROM "PassbookEntry" AS entry
        JOIN "User" AS member ON member."id" = entry."memberId"
        WHERE member."role" = ${activeMember.role}
        ORDER BY entry."memberId", entry."entryDate" DESC, entry."createdAt" DESC, entry."id" DESC
      ) AS latest
    `,
    prisma.payment.count({ where: { status: "PENDING" } }),
    prisma.payment.aggregate({
      where: {
        installmentMonth: currentMonth,
        status: "VERIFIED",
        paymentType: "MONTHLY_INSTALLMENT",
        member: activeMember,
      },
      _sum: { amount: true },
    }),
    prisma.businessInvestment.aggregate({
      where: { status: "ACTIVE" },
      _sum: { capitalInvested: true },
    }),
  ]);

  const monthlyExpected = members.reduce((sum, member) => sum + Number(member._sum.monthlyCommitment ?? 0), 0);
  const currentMonthCollected = Number(collected._sum.amount ?? 0);
  return {
    totalAUM: Number(balances[0].total),
    totalMembers: members.reduce((sum, member) => sum + member._count._all, 0),
    investmentMembers: members.find(({ fundType }) => fundType === "INVESTMENT")?._count._all ?? 0,
    savingsMembers: members.find(({ fundType }) => fundType === "SAVINGS")?._count._all ?? 0,
    totalShares: members.reduce((sum, member) => sum + (member._sum.activeShares ?? 0), 0),
    pendingPaymentsCount,
    monthlyExpected,
    currentMonth,
    currentMonthCollected,
    collectionRate: monthlyExpected > 0 ? Math.round((currentMonthCollected / monthlyExpected) * 100) : 0,
    totalBusinessCapital: Number(business._sum.capitalInvested ?? 0),
  };
}
