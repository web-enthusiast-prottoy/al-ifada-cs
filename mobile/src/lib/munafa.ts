import type { ProfitCreditItem } from "@/lib/types";

const timeZone = "Asia/Dhaka";
const yearFormat = new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone });
const monthFormat = new Intl.DateTimeFormat("bn-BD", { month: "long", timeZone });
const shortDateFormat = new Intl.DateTimeFormat("bn-BD", { month: "short", day: "numeric", timeZone });
const percentageFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });

function cycleTimestamp(entry: ProfitCreditItem) {
  const end = Date.parse(entry.distribution.cycleEndDate);
  return Number.isFinite(end) ? end : Date.parse(entry.creditedAt);
}

export function distributionYear(entry: ProfitCreditItem) {
  const time = cycleTimestamp(entry);
  return Number.isFinite(time) ? yearFormat.format(time) : null;
}

export function munafaRatio(value: string | undefined, capital: number | undefined) {
  if (value === undefined || capital === undefined || capital <= 0 || !Number.isFinite(Number(value))) return "—";
  return `${percentageFormat.format(Number(value))}%`;
}

export function distributionChartEntries(history: ProfitCreditItem[]) {
  const months = new Map<string, number>();
  const sorted = history
    .map((entry) => ({ entry, time: cycleTimestamp(entry) }))
    .filter(({ time, entry }) => Number.isFinite(time) && Number.isFinite(entry.profitAmount))
    .sort((a, b) => a.time - b.time || a.entry.id.localeCompare(b.entry.id));

  for (const { time } of sorted) {
    const month = monthFormat.format(time);
    months.set(month, (months.get(month) ?? 0) + 1);
  }

  return sorted.map(({ entry, time }) => {
    const month = monthFormat.format(time);
    return { entry, label: (months.get(month) ?? 0) > 1 ? shortDateFormat.format(time) : month };
  });
}

export function distributionChartScale(amounts: number[]) {
  const low = Math.min(0, ...amounts);
  const high = Math.max(0, ...amounts);
  const target = (high - low) / 3 || 1;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const unit = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= target) ?? 10;
  const step = Math.max(0.01, unit * magnitude);
  const min = Math.floor(low / step) * step;
  const max = low === high ? step * 3 : Math.ceil(high / step) * step;
  const intervals = Math.round((max - min) / step);
  const ticks = Array.from({ length: intervals + 1 }, (_, index) => min + step * index);
  return { min, max, ticks };
}
