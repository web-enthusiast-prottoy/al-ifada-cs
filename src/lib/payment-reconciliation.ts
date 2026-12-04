import { Prisma, type PortalSettings } from "@prisma/client";

export const paymentSlipMaxBytes = 4 * 1024 * 1024;
const methods = ["BKASH", "NAGAD", "ROCKET", "BANK_TRANSFER"] as const;
type TransferMethod = typeof methods[number];
const walletFields = { BKASH: "bkashNumber", NAGAD: "nagadNumber", ROCKET: "rocketNumber" } as const;

export class PaymentDecisionError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function normalize(value: string) {
  return value.normalize("NFKC").replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
}

export function paymentReferenceKey(value: string) {
  return normalize(value).replace(/\s+/gu, "").toUpperCase();
}

export function isPaymentReference(value: string) {
  return /^[A-Z0-9][A-Z0-9._/#:-]{3,99}$/.test(value);
}

export function parsePaymentAmount(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const input = normalize(String(value)).trim();
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(input)) return null;
  const amount = new Prisma.Decimal(input);
  return amount.gt(0) && amount.lte(10_000_000) ? amount : null;
}

export function isTransferMethod(value: string): value is TransferMethod {
  return methods.some((method) => method === value);
}

export function receivingAccountScope(method: string, account: string, bankName = "") {
  if (method === "CASH") return "OFFICE";
  const number = normalize(account).replace(/[\s()+-]/gu, "");
  if (!/^\d{5,48}$/.test(number)) return null;
  if (method !== "BANK_TRANSFER") return isTransferMethod(method) ? number.replace(/^880(?=1\d{9}$)/, "0") : null;
  const bank = normalize(bankName).toUpperCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  return bank && bank.length <= 120 ? `${bank}:${number}` : null;
}

export function configuredReceivingAccountScope(method: TransferMethod, settings: PortalSettings) {
  return method === "BANK_TRANSFER"
    ? receivingAccountScope(method, settings.bankAccountNumber, settings.bankName)
    : receivingAccountScope(method, settings[walletFields[method]]);
}

export function isOwnedPaymentSlip(key: string, memberId: string) {
  const prefix = `slips/${memberId}/`;
  return key.startsWith(prefix)
    && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|png|webp|pdf)$/.test(key.slice(prefix.length));
}

export function paymentStatementDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  const dhakaToday = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return value <= dhakaToday ? value : null;
}
