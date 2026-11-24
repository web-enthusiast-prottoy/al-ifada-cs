export type ProfitPeriod = "monthly" | "yearly";

export interface ProfitAmounts {
  grossProfit: number;
  fundAmount: number;
  memberAmount: number;
}

export interface ProfitReport {
  years: number[];
  totals: ProfitAmounts;
  buckets: (ProfitAmounts & { number: number })[];
  distributionCount: number;
}

const dhakaDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

export function dhakaCalendar(date: Date) {
  const parts = Object.fromEntries(dhakaDate.formatToParts(date).map(({ type, value }) => [type, value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}
