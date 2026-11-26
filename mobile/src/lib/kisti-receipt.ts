import { formatMonthLabel, paymentMethodLabel } from "@/lib/format";
import { escapeHtml, passbookDate, passbookMoney } from "@/lib/passbook-document";
import type { PaymentItem } from "@/lib/types";

export function receiptFields(payment: PaymentItem) {
  return [
    ["কিস্তির মাস", formatMonthLabel(payment.installmentMonth)],
    ["জমার মাধ্যম", paymentMethodLabel(payment.paymentMethod)],
    ["লেনদেন নম্বর", payment.transactionId || "—"],
    ["জমার তারিখ", passbookDate(payment.submittedAt)],
  ] as const;
}

export function kistiReceipt(payment: PaymentItem, member: { fullName: string; memberId: string }) {
  const rows = receiptFields(payment).map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`,
  ).join("");
  return `<!doctype html>
<html lang="bn"><head><meta charset="utf-8"><title>কিস্তির রসিদ</title>
<style>
  @page { margin: 15mm; }
  body { font: 14px "Noto Sans Bengali", "Kohinoor Bangla", sans-serif; color: #11291e; }
  main { max-width: 480px; margin: 0 auto; padding: 20px; border: 1px solid #dbe2db; border-radius: 12px; }
  header { border-bottom: 1px solid #dbe2db; padding-bottom: 12px; }
  h1 { font-size: 23px; margin: 0; }
  p { margin: 6px 0; }
  strong { font-size: 30px; color: #0a5c36; }
  dl > div { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid #e6ebe5; }
  dd { margin: 0; text-align: right; overflow-wrap: anywhere; }
</style></head><body><main>
<header><h1>আল-ইফাদা · কিস্তির রসিদ</h1><p>${escapeHtml(member.fullName)} (${escapeHtml(member.memberId)})</p></header>
<p>জমার পরিমাণ</p><strong>${passbookMoney(payment.amount)}</strong>
<dl>${rows}</dl><p>অনুমোদিত</p>
</main></body></html>`;
}
