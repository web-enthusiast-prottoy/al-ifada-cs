import type { PortalSettings } from "@prisma/client";

export interface QardOptions {
  open: boolean;
  repaymentMonths: number[];
  reasons: string[];
  officeDocuments: string[];
}

export function qardOptions(settings: Pick<PortalSettings, "qardOpen" | "qardRepaymentMonths" | "qardReasons" | "qardOfficeDocuments">): QardOptions {
  const repaymentMonths = Array.from(new Set(
    settings.qardRepaymentMonths.split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isSafeInteger(value) && value > 0)
  )).sort((a, b) => a - b);
  const reasons = Array.from(new Set(
    settings.qardReasons.split("|").map((reason) => reason.trim()).filter(Boolean)
  ));
  const officeDocuments = settings.qardOfficeDocuments.split("|")
    .map((item) => item.trim()).filter(Boolean);

  return {
    open: settings.qardOpen && repaymentMonths.length > 0 && reasons.length > 0,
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
  const limitPoisha = member.fundType === "SAVINGS" ? Math.max(0, Math.floor(Math.round(balance * 100) / 2)) : 0;
  return {
    isEligible: member.status === "ACTIVE" && member.fundType === "SAVINGS" && monthsActive >= monthsRequired,
    monthsActive,
    monthsRequired,
    maxBorrowingLimit: limitPoisha / 100,
    limitPoisha,
  };
}
