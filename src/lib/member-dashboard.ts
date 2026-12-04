import { Prisma } from "@prisma/client";
import type { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { qardEligibility } from "@/lib/qard";

type Member = NonNullable<Awaited<ReturnType<typeof getAuthenticatedUser>>>;

const monthFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit",
});

export async function getMemberMetrics(user: Member) {
  const currentYearMonth = monthFormat.format(new Date());
  const [latest, currentMonthPayments, profit, approvedWithdrawals] = await Promise.all([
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
    prisma.withdrawalRequest.aggregate({
      where: { memberId: user.id, status: "APPROVED" }, _sum: { amountPoisha: true },
    }),
  ]);
  const totalAccumulatedSavings = Number(latest?.runningBalance ?? 0);
  const totalProfitEarned = Number(profit._sum.profitAmount ?? 0);
  const availableSavings = Prisma.Decimal.max(0, new Prisma.Decimal(latest?.runningBalance ?? 0)
    .minus(new Prisma.Decimal(approvedWithdrawals._sum.amountPoisha ?? 0).div(100)));

  const paid = currentMonthPayments.filter((payment) => payment.status === "VERIFIED")
    .reduce((sum, payment) => sum.plus(payment.amount), new Prisma.Decimal(0));
  const pending = currentMonthPayments.filter((payment) => payment.status === "PENDING")
    .reduce((sum, payment) => sum.plus(payment.amount), new Prisma.Decimal(0));
  const due = Prisma.Decimal.max(0, new Prisma.Decimal(user.monthlyCommitment).minus(paid));
  const rejected = currentMonthPayments.find((payment) => payment.status === "REJECTED" || payment.status === "REVERSED");
  const currentMonthStatus = due.isZero() ? "PAID" : pending.gt(0) ? "PENDING"
    : paid.gt(0) ? "PARTIAL" : rejected ? "REJECTED" : "DUE";
  const currentMonthPayment = currentMonthPayments.find((payment) => {
    if (currentMonthStatus === "PENDING") return payment.status === "PENDING";
    if (currentMonthStatus === "PAID" || currentMonthStatus === "PARTIAL") return payment.status === "VERIFIED";
    return payment.id === rejected?.id;
  }) ?? null;

  const returnOnSpentPercent = totalAccumulatedSavings > 0
    ? ((totalProfitEarned / totalAccumulatedSavings) * 100).toFixed(1)
    : "0.0";

  return {
    totalAccumulatedSavings,
    activeShares: user.activeShares,
    monthlyCommitment: Number(user.monthlyCommitment),
    currentMonthStatus,
    currentMonthPayment: currentMonthPayment && {
      ...currentMonthPayment,
      amount: Number(currentMonthPayment.amount),
      status: currentMonthPayment.status === "REVERSED" ? "REJECTED" : currentMonthPayment.status,
      rejectionReason: currentMonthPayment.reversalReason ?? currentMonthPayment.rejectionReason,
    },
    currentYearMonth,
    currentMonthPaidAmount: Number(paid),
    currentMonthPendingAmount: Number(pending),
    currentMonthDueAmount: Number(due),
    totalProfitEarned,
    returnOnSpentPercent,
    qardStatus: qardEligibility(user, Number(availableSavings)),
  } as const;
}

export async function getMemberProfitHistory(memberId: string, take?: number) {
  const credits = await prisma.memberProfitCredit.findMany({
    where: { memberId },
    select: {
      id: true, creditedAt: true, profitAmount: true, shareCount: true,
      distribution: { select: { cycleName: true, period: true, payoutTreatment: true } },
    },
    orderBy: [{ creditedAt: "desc" }, { id: "desc" }],
    take,
  });
  return credits.map((credit) => ({ ...credit, profitAmount: Number(credit.profitAmount) }));
}

export async function getMemberPassbook(memberId: string, withdrawalsOnly = false) {
  const entries = await prisma.passbookEntry.findMany({
    where: { memberId, ...(withdrawalsOnly && { withdrawalAmount: { gt: 0 } }) },
    orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }, { id: "asc" }],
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
  return entries.map((entry) => ({
    ...entry,
    depositAmount: Number(entry.depositAmount),
    withdrawalAmount: Number(entry.withdrawalAmount),
    runningBalance: Number(entry.runningBalance),
  }));
}
