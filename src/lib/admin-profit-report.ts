import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { dhakaCalendar, type ProfitAmounts, type ProfitPeriod, type ProfitReport } from "@/lib/profit-report";

function startOfDhakaMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month - 1, 1) - 6 * 60 * 60 * 1000);
}

function zeroAmounts() {
  return { grossProfit: new Prisma.Decimal(0), fundAmount: new Prisma.Decimal(0), memberAmount: new Prisma.Decimal(0) };
}

function addDistribution(amounts: ReturnType<typeof zeroAmounts>, row: {
  totalGrossProfit: Prisma.Decimal;
  devFundCut40: Prisma.Decimal;
  distributablePool60: Prisma.Decimal;
}) {
  amounts.grossProfit = amounts.grossProfit.plus(row.totalGrossProfit);
  amounts.fundAmount = amounts.fundAmount.plus(row.devFundCut40);
  amounts.memberAmount = amounts.memberAmount.plus(row.distributablePool60);
}

function reportAmounts(amounts: ReturnType<typeof zeroAmounts>): ProfitAmounts {
  return {
    grossProfit: amounts.grossProfit.toNumber(),
    fundAmount: amounts.fundAmount.toNumber(),
    memberAmount: amounts.memberAmount.toNumber(),
  };
}

export async function getProfitReport(period: ProfitPeriod, year: number, month: number, currentYear: number): Promise<ProfitReport> {
  const monthly = period === "monthly";
  const executedAt = monthly
    ? { gte: startOfDhakaMonth(year, month), lt: startOfDhakaMonth(year, month + 1) }
    : { gte: startOfDhakaMonth(year, 1), lt: startOfDhakaMonth(year + 1, 1) };
  const [oldest, distributions] = await Promise.all([
    prisma.profitDistribution.findFirst({ orderBy: { executedAt: "asc" }, select: { executedAt: true } }),
    prisma.profitDistribution.findMany({
      where: { executedAt },
      select: { executedAt: true, totalGrossProfit: true, devFundCut40: true, distributablePool60: true },
    }),
  ]);

  const buckets = Array.from({ length: monthly ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 12 },
    (_, index) => ({ number: index + 1, ...zeroAmounts() }));
  const totals = zeroAmounts();
  for (const distribution of distributions) {
    const date = dhakaCalendar(distribution.executedAt);
    const bucket = buckets[(monthly ? date.day : date.month) - 1];
    addDistribution(bucket, distribution);
    addDistribution(totals, distribution);
  }

  const firstYear = Math.min(year, currentYear, oldest ? dhakaCalendar(oldest.executedAt).year : currentYear);
  const years = Array.from({ length: Math.max(year, currentYear) - firstYear + 1 }, (_, index) => firstYear + index).reverse();
  return {
    years,
    totals: reportAmounts(totals),
    buckets: buckets.map((bucket) => ({ number: bucket.number, ...reportAmounts(bucket) })),
    distributionCount: distributions.length,
  };
}
