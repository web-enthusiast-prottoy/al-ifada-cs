const BENGALI_NUMERALS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBengaliNumerals(val: number | string): string {
  return String(val).replace(/\d/g, (d) => BENGALI_NUMERALS[parseInt(d, 10)]);
}

export function banglaDigitsToAscii(value: string): string {
  return value.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
}

export function formatBDT(amount: number, useBengali = true): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(amount);
  return useBengali ? `৳${toBengaliNumerals(formatted)}` : `৳${formatted}`;
}

export function formatDate(dateString: string | Date, useBengali = true): string {
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return String(dateString);
  const formatted = d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return useBengali ? toBengaliNumerals(formatted) : formatted;
}

const MONTHS_BN = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

export function formatMonthLabel(yearMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!match) return toBengaliNumerals(yearMonth);
  const monthIdx = parseInt(match[2], 10) - 1;
  const monthName = MONTHS_BN[monthIdx] || match[2];
  return `${monthName} ${toBengaliNumerals(match[1])}`;
}

export function currentDhakaYearMonth(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
}

export function currentDhakaDay(): number {
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
  }).format(new Date());
  return parseInt(day, 10) || 1;
}

export function paymentMethodLabel(method: string): string {
  switch (method) {
    case "BKASH":
      return "বিকাশ (bKash)";
    case "NAGAD":
      return "নগদ (Nagad)";
    case "ROCKET":
      return "রকেট (Rocket)";
    case "BANK_TRANSFER":
      return "ব্যাংক ট্রান্সফার";
    case "CASH":
      return "নগদ (অফিস)";
    default:
      return method;
  }
}

export function fundTypeLabel(fundType: string): string {
  return fundType === "SAVINGS" ? "সেভিংস ফান্ড (মূলধন সংরক্ষণ)" : "ইনভেস্টমেন্ট ফান্ড (ব্যবসায়িক অংশীদারিত্ব)";
}

export function memberStatusLabel(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "সক্রিয় সদস্য";
    case "PENDING":
      return "যাচাই অপেক্ষমাণ";
    case "SUSPENDED":
      return "সাময়িক স্থগিত";
    case "WITHDRAWN":
      return "প্রত্যাহারকৃত";
    default:
      return status;
  }
}
