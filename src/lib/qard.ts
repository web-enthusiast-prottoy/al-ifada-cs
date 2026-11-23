export interface QardOptions {
  open: boolean;
  repaymentMonths: number[];
  reasons: string[];
  officeDocuments: string[];
}

const defaultReasons = ["চিকিৎসার খরচ", "শিক্ষার খরচ", "পারিবারিক জরুরি খরচ", "অন্যান্য"];
const defaultOfficeDocuments = [
  "সদস্য আইডি বা পাসবই",
  "আবেদনকারী ও জামিনদারের জাতীয় পরিচয়পত্র",
  "ঋণের কারণের কাগজ, থাকলে",
];

export function qardOptions(): QardOptions {
  const repaymentMonths = Array.from(new Set(
    (process.env.ACS_QARD_REPAYMENT_MONTHS ?? "1,6,12").split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isSafeInteger(value) && value > 0)
  )).sort((a, b) => a - b);
  const reasons = Array.from(new Set(
    (process.env.ACS_QARD_REASONS ?? defaultReasons.join("|")).split("|").map((reason) => reason.trim()).filter(Boolean)
  ));
  const officeDocuments = (process.env.ACS_QARD_OFFICE_DOCUMENTS ?? defaultOfficeDocuments.join("|")).split("|")
    .map((item) => item.trim()).filter(Boolean);

  return {
    open: process.env.ACS_QARD_APPLICATIONS_OPEN === "true" && repaymentMonths.length > 0 && reasons.length > 0,
    repaymentMonths,
    reasons,
    officeDocuments,
  };
}

const dhakaCalendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
});

export function qardEligibility(
  member: { fundType: string; status: string; joinedDate: Date },
  balance: number,
  now = new Date(),
) {
  const [joinYear, joinMonth, joinDay] = dhakaCalendar.format(member.joinedDate).split("-").map(Number);
  const [year, month, day] = dhakaCalendar.format(now).split("-").map(Number);
  const monthsRequired = 12;
  const monthsActive = Math.max(0, (year - joinYear) * 12 + month - joinMonth - Number(day < joinDay));
  const limitPoisha = member.fundType === "SAVINGS" ? Math.max(0, Math.floor(balance * 50)) : 0;
  return {
    isEligible: member.status === "ACTIVE" && member.fundType === "SAVINGS" && monthsActive >= monthsRequired,
    monthsActive,
    monthsRequired,
    maxBorrowingLimit: limitPoisha / 100,
    limitPoisha,
  };
}
