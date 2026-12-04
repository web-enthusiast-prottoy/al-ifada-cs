import { escapeHtml, passbookDate, passbookMoney } from "@/lib/passbook-document";

export type WithdrawalReceipt = {
  receiptId: string;
  payoutReference: string;
  settledAt: string;
  memberName: string;
  memberCode: string;
  passbookNumber: string | null;
};

export function withdrawalReceiptDocument(receipt: WithdrawalReceipt, amountPoisha: number) {
  const fields = [
    ["রসিদ নম্বর", receipt.receiptId],
    ["সদস্যের নাম", receipt.memberName],
    ["সদস্য আইডি", receipt.memberCode],
    ["পাসবই নম্বর", receipt.passbookNumber ?? "—"],
    ["লেনদেন নম্বর", receipt.payoutReference],
    ["টাকা পাঠানোর তারিখ", passbookDate(receipt.settledAt)],
  ];
  const rows = fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
  return `<!doctype html>
<html lang="bn"><head><meta charset="utf-8"><title>উত্তোলনের রসিদ</title>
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
<header><h1>উত্তোলনের রসিদ</h1><p>আল-ইফাদা কো-অপারেটিভ সেভিংস</p></header>
<p>উত্তোলনের পরিমাণ</p><strong>${passbookMoney(amountPoisha / 100)}</strong>
<dl>${rows}</dl><p>টাকা পাঠানো হয়েছে</p>
</main></body></html>`;
}
