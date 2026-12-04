export const withdrawalStatusLabels: Record<string, string> = {
  PENDING: "পর্যালোচনার অপেক্ষায়",
  REVIEWED: "পর্যালোচিত",
  APPROVED: "অনুমোদিত · টাকা পাঠানো বাকি",
  REJECTED: "বাতিল হয়েছে",
  SETTLED: "টাকা পাঠানো হয়েছে",
};

export type WithdrawalReceipt = {
  receiptId: string;
  payoutReference: string;
  settledAt: string;
  memberName: string;
  memberCode: string;
  passbookNumber: string | null;
};

export type WithdrawalItem = {
  id: string;
  amountPoisha: number;
  status: string;
  reviewNote: string | null;
  submittedAt: string;
  receipt: WithdrawalReceipt | null;
};

export type WithdrawalsPage = {
  requests: WithdrawalItem[];
  canSubmit: boolean;
  nextCursor: string | null;
};

const money = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat("bn-BD", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka",
});

export function withdrawalAmount(amountPoisha: number) {
  return `৳${money.format(amountPoisha / 100)}`;
}

export function withdrawalDate(value: Date | string) {
  return date.format(new Date(value));
}
