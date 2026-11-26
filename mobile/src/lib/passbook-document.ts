import { toBengaliNumerals } from "@/lib/format";
import type { PassbookEntryItem, PassbookResponse } from "@/lib/types";

const money = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat("bn-BD", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Dhaka",
});

export function passbookMoney(value: number) {
  return `${value < 0 ? "−" : ""}৳${toBengaliNumerals(money.format(Math.abs(value)))}`;
}

export function passbookDate(value?: string) {
  if (!value) return "—";
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? date.format(timestamp) : "—";
}

export function newestPassbookEntries(entries: PassbookEntryItem[]) {
  const time = (value?: string) => (value ? Date.parse(value) || 0 : 0);
  return [...entries].sort((first, second) =>
    time(second.entryDate) - time(first.entryDate) ||
    time(second.createdAt) - time(first.createdAt) ||
    second.id.localeCompare(first.id));
}

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function passbookDocument(
  data: PassbookResponse,
  joinedDate: string | undefined,
) {
  const entries = newestPassbookEntries(data.entries);
  const currentBalance = passbookMoney(entries[0]?.runningBalance ?? 0);
  const member = data.member;
  const number = data.passbookNumber ? toBengaliNumerals(data.passbookNumber) : "অপেক্ষমাণ";
  const rows = entries.map((entry) => {
    const deposit = entry.depositAmount > 0 ? `+${passbookMoney(entry.depositAmount)}` : "—";
    const withdrawal = entry.withdrawalAmount > 0 ? `−${passbookMoney(entry.withdrawalAmount)}` : "—";
    return `<tr>
      <td>${passbookDate(entry.entryDate)}</td>
      <td>${escapeHtml(entry.particulars)}</td>
      <td class="numeric">${deposit}</td>
      <td class="numeric">${withdrawal}</td>
      <td class="numeric">${passbookMoney(entry.runningBalance)}</td>
      <td>${escapeHtml(entry.signatureHash?.slice(0, 12) || "—")}</td>
    </tr>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="utf-8">
  <title>আল-ইফাদা ডিজিটাল পাসবই</title>
  <style>
    @page { margin: 14mm; }
    body { color: #11291e; font: 13px "Noto Sans Bengali", "Kohinoor Bangla", sans-serif; }
    header { border-bottom: 2px solid #0a5c36; padding-bottom: 14px; margin-bottom: 18px; break-inside: avoid; }
    h1 { margin: 0 0 10px; font-size: 23px; }
    dl { display: grid; grid-template-columns: repeat(2, 1fr); gap: 9px; margin: 0; }
    dt { color: #53635a; }
    dd { margin: 2px 0 0; font-weight: bold; }
    table { border-collapse: collapse; width: 100%; font-size: 11px; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
    th, td { border-bottom: 1px solid #dbe2db; text-align: left; padding: 8px 5px; overflow-wrap: anywhere; }
    th { background: #edf5ef; }
    .numeric { text-align: right; white-space: nowrap; }
  </style>
</head>
<body>
  <header>
    <h1>আল-ইফাদা ডিজিটাল পাসবই</h1>
    <dl>
      <div><dt>সদস্যের নাম</dt><dd>${escapeHtml(member.name)}</dd></div>
      <div><dt>সদস্য আইডি</dt><dd>${escapeHtml(member.memberId)}</dd></div>
      <div><dt>পাসবই নম্বর</dt><dd>${escapeHtml(number)}</dd></div>
      <div><dt>যোগদানের তারিখ</dt><dd>${passbookDate(joinedDate)}</dd></div>
      <div><dt>সক্রিয় শেয়ার</dt><dd>${escapeHtml(toBengaliNumerals(member.shares))}টি</dd></div>
      <div><dt>বর্তমান ব্যালেন্স</dt><dd>${currentBalance}</dd></div>
    </dl>
  </header>
  <table>
    <thead>
      <tr><th>তারিখ</th><th>বিবরণ</th><th class="numeric">জমা</th>
          <th class="numeric">উত্তোলন</th><th class="numeric">স্থিতি</th><th>স্বাক্ষর কোড</th></tr>
    </thead>
    <tbody>${rows || '<tr><td colspan="6">পাসবইয়ে এখনও কোনো লেনদেন নেই।</td></tr>'}</tbody>
  </table>
</body>
</html>`;
}
