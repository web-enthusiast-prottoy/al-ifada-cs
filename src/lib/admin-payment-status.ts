export const paymentStatuses = {
  PENDING: { label: "অপেক্ষমাণ", style: "bg-amber-50 text-amber-900" },
  VERIFIED: { label: "অনুমোদিত", style: "bg-acs-emerald-50 text-acs-emerald-800" },
  REJECTED: { label: "বাতিল", style: "bg-red-50 text-red-800" },
  REVERSED: { label: "সংশোধিত", style: "bg-red-50 text-red-800" },
} as const;

export type PaymentStatus = keyof typeof paymentStatuses;

export function isPaymentStatus(value: string | null): value is PaymentStatus {
  return value !== null && Object.hasOwn(paymentStatuses, value);
}
