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

export interface ProfitProposalSummary {
  id: string;
  period: string;
  cycleName: string;
  grossProfit: string;
  status: string;
  revision: number;
  mine: boolean;
  proposedByName: string;
  proposedAt: string;
  decisionNote: string | null;
}

export interface ProfitProposalDetail extends ProfitProposalSummary {
  sourceReference: string;
  fundAmount: string;
  memberAmount: string;
  eligibleShares: number;
  allocationCount: number;
  allocations: { memberNumber: string; shareCount: number; amount: string }[];
  hasMore: boolean;
}

export function parseProfitPoisha(input: unknown): bigint | null {
  if (typeof input !== "string" && typeof input !== "number") return null;
  const value = String(input).trim().replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09E6));
  const parts = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(value);
  if (!parts) return null;
  const poisha = BigInt(parts[1]) * 100n + BigInt((parts[2] ?? "").padEnd(2, "0"));
  return poisha > 0n ? poisha : null;
}

export function poishaToBdt(poisha: bigint): string {
  return `${poisha / 100n}.${(poisha % 100n).toString().padStart(2, "0")}`;
}

export function splitProfitPoisha(gross: bigint) {
  const member = (gross * 60n + 50n) / 100n;
  return { fund: gross - member, member };
}

export function profitPeriod(date: Date) {
  const { year, month } = dhakaCalendar(date);
  return `${year}-${String(month).padStart(2, "0")}`;
}
