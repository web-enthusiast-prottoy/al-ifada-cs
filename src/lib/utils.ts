import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const BENGALI_NUMERALS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBengaliNumerals(val: number | string): string {
  const str = String(val);
  return str.replace(/\d/g, (d) => BENGALI_NUMERALS[parseInt(d, 10)]);
}

export function formatBDT(amount: number, useBengali = true): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(amount);

  if (useBengali) {
    return `৳${toBengaliNumerals(formatted)}`;
  }
  return `৳${formatted}`;
}

export function formatDate(dateString: string | Date, useBengali = true): string {
  const d = new Date(dateString);
  const formatted = d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return useBengali ? toBengaliNumerals(formatted) : formatted;
}
