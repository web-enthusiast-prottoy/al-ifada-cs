import { prisma } from "@/lib/prisma";
import { dhakaCalendar, type ProfitAmounts, type ProfitPeriod, type ProfitReport } from "@/lib/profit-report";

function startOfDhakaMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month - 1, 1) - 6 * 60 * 60 * 1000);
}

function zeroAmounts(): ProfitAmounts {
  return { grossProfit: 0, fundAmount: 0, memberAmount: 0 };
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
    bucket.grossProfit += distribution.totalGrossProfit;
    bucket.fundAmount += distribution.devFundCut40;
    bucket.memberAmount += distribution.distributablePool60;
    totals.grossProfit += distribution.totalGrossProfit;
    totals.fundAmount += distribution.devFundCut40;
    totals.memberAmount += distribution.distributablePool60;
  }

  const firstYear = Math.min(year, currentYear, oldest ? dhakaCalendar(oldest.executedAt).year : currentYear);
  const years = Array.from({ length: Math.max(year, currentYear) - firstYear + 1 }, (_, index) => firstYear + index).reverse();
  return { years, totals, buckets, distributionCount: distributions.length };
}
