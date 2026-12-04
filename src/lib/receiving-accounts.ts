export const mobileAccountFields = [
  ["bkashNumber", "বিকাশ নম্বর"], ["nagadNumber", "নগদ নম্বর"], ["rocketNumber", "রকেট নম্বর"],
] as const;

export const bankAccountFields = [
  ["bankName", "ব্যাংকের নাম"], ["bankAccountName", "ব্যাংক অ্যাকাউন্টের নাম"],
  ["bankAccountNumber", "ব্যাংক অ্যাকাউন্ট নম্বর"], ["bankBranch", "ব্যাংকের শাখা"], ["bankRoutingNumber", "রাউটিং নম্বর"],
] as const;

export const receivingAccountFields = [...mobileAccountFields, ...bankAccountFields] as const;
type ReceivingAccountField = (typeof receivingAccountFields)[number][0];
type ReceivingAccounts = Record<ReceivingAccountField, string>;

export function readReceivingAccounts(input: unknown, requireComplete = true) {
  if (!input || typeof input !== "object") return null;
  const record = input as Record<string, unknown>;
  const result = {} as ReceivingAccounts;
  for (const [key] of receivingAccountFields) {
    const value = record[key];
    if (typeof value !== "string" || value.length > 120 || value.includes("\0")) return null;
    result[key] = value.trim();
  }
  const bankComplete = result.bankName && result.bankAccountName && result.bankAccountNumber;
  if (requireComplete && !bankComplete && bankAccountFields.some(([key]) => result[key])) return null;
  return result;
}

export function changedReceivingFields(current: ReceivingAccounts, next: ReceivingAccounts) {
  return receivingAccountFields.filter(([field]) => current[field] !== next[field]).map(([field]) => field);
}
