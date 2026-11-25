import type { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { qardEligibility } from "@/lib/qard";

type Member = NonNullable<Awaited<ReturnType<typeof getAuthenticatedUser>>>;

const monthFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit",
});

export async function getMemberMetrics(user: Member) {
  const currentYearMonth = monthFormat.format(new Date());
  const [latest, currentMonthPayments, profit] = await Promise.all([
    prisma.passbookEntry.findFirst({
      where: { memberId: user.id },
      orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      select: { runningBalance: true },
    }),
    prisma.payment.findMany({
      where: {
        memberId: user.id,
        installmentMonth: currentYearMonth,
        paymentType: "MONTHLY_INSTALLMENT",
      },
      orderBy: { submittedAt: "desc" },
    }),
    prisma.memberProfitCredit.aggregate({
      where: { memberId: user.id },
      _sum: { profitAmount: true },
    }),
  ]);
  const totalAccumulatedSavings = latest?.runningBalance ?? 0;
  const totalProfitEarned = profit._sum.profitAmount ?? 0;

  const paidPoisha = currentMonthPayments
    .filter((payment) => payment.status === "VERIFIED")
    .reduce((sum, payment) => sum + Math.round(payment.amount * 100), 0);
  const pendingPoisha = currentMonthPayments
    .filter((payment) => payment.status === "PENDING")
    .reduce((sum, payment) => sum + Math.round(payment.amount * 100), 0);
  const duePoisha = Math.max(0, Math.round(user.monthlyCommitment * 100) - paidPoisha);
  const currentMonthStatus = duePoisha === 0 ? "PAID" : pendingPoisha > 0 ? "PENDING"
    : paidPoisha > 0 ? "PARTIAL" : currentMonthPayments.some((payment) => payment.status === "REJECTED") ? "REJECTED" : "DUE";
  const currentMonthPayment = currentMonthPayments.find((payment) => {
    if (currentMonthStatus === "PENDING") return payment.status === "PENDING";
    if (currentMonthStatus === "PAID" || currentMonthStatus === "PARTIAL") return payment.status === "VERIFIED";
    return payment.status === "REJECTED";
  }) ?? null;

  const returnOnSpentPercent = totalAccumulatedSavings > 0
    ? ((totalProfitEarned / totalAccumulatedSavings) * 100).toFixed(1)
    : "0.0";

  return {
    totalAccumulatedSavings,
    activeShares: user.activeShares,
    monthlyCommitment: user.monthlyCommitment,
    currentMonthStatus,
    currentMonthPayment,
    currentYearMonth,
    currentMonthPaidAmount: paidPoisha / 100,
    currentMonthPendingAmount: pendingPoisha / 100,
    currentMonthDueAmount: duePoisha / 100,
    totalProfitEarned,
    returnOnSpentPercent,
    qardStatus: qardEligibility(user, totalAccumulatedSavings),
  } as const;
}

export function getMemberProfitHistory(memberId: string, take?: number) {
  return prisma.memberProfitCredit.findMany({
    where: { memberId },
    select: {
      id: true, creditedAt: true, profitAmount: true, shareCount: true,
      distribution: { select: { cycleName: true } },
    },
    orderBy: [{ creditedAt: "desc" }, { id: "desc" }],
    take,
  });
}

export function getMemberPassbook(memberId: string, withdrawalsOnly = false) {
  return prisma.passbookEntry.findMany({
    where: { memberId, ...(withdrawalsOnly && { withdrawalAmount: { gt: 0 } }) },
    orderBy: { entryDate: "asc" },
    include: {
      payment: {
        select: {
          paymentMethod: true,
          transactionId: true,
          installmentMonth: true,
        },
      },
    },
  });
}
