import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { qardOptions } from "@/lib/qard";

export async function PATCH(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (user?.role !== "ADMIN" || user.status !== "ACTIVE") {
      return NextResponse.json({ error: "কেবল সক্রিয় অ্যাডমিন এই সেটিংস পরিবর্তন করতে পারবেন।" }, { status: 403 });
    }
    const form = await request.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "সেটিংসের তথ্য সঠিকভাবে দিন।" }, { status: 400 });
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const accounts = {
      bkashNumber: field("bkashNumber"),
      nagadNumber: field("nagadNumber"),
      rocketNumber: field("rocketNumber"),
      bankName: field("bankName"),
      bankAccountName: field("bankAccountName"),
      bankAccountNumber: field("bankAccountNumber"),
      bankBranch: field("bankBranch"),
      bankRoutingNumber: field("bankRoutingNumber"),
    };
    const bankFields = [accounts.bankName, accounts.bankAccountName, accounts.bankAccountNumber];
    if (Object.values(accounts).some((value) => value.length > 120)
      || (bankFields.some(Boolean) && !bankFields.every(Boolean))) {
      return NextResponse.json({ error: "ব্যাংকের নাম, অ্যাকাউন্টের নাম এবং অ্যাকাউন্ট নম্বর একসঙ্গে দিন।" }, { status: 400 });
    }
    const installmentStartDay = Number(field("installmentStartDay"));
    const installmentEndDay = Number(field("installmentEndDay"));
    if (!Number.isInteger(installmentStartDay) || !Number.isInteger(installmentEndDay)
      || installmentStartDay < 1 || installmentEndDay > 31 || installmentStartDay > installmentEndDay) {
      return NextResponse.json({ error: "কিস্তি দেওয়ার সময়ের শুরু ও শেষের দিন ঠিক করে দিন।" }, { status: 400 });
    }
    const qard = {
      qardOpen: form.get("qardOpen") === "on",
      qardRepaymentMonths: field("qardRepaymentMonths"),
      qardReasons: field("qardReasons").split(/\r?\n/).filter((line) => line.trim()).join("|"),
      qardOfficeDocuments: field("qardOfficeDocuments").split(/\r?\n/).filter((line) => line.trim()).join("|"),
    };
    if (qard.qardRepaymentMonths.length > 120 || qard.qardReasons.length > 2000 || qard.qardOfficeDocuments.length > 2000
      || (qard.qardRepaymentMonths && !qard.qardRepaymentMonths.split(",").every((value) =>
        /^\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value)) && Number(value) > 0))
      || (qard.qardOpen && !qardOptions(qard).open)) {
      return NextResponse.json({ error: "ঋণের আবেদনের কারণ ও ফেরতের সময় ঠিক করে দিন।" }, { status: 400 });
    }
    const revision = Number(field("revision"));
    if (!field("revision") || !Number.isSafeInteger(revision) || revision < 0) {
      return NextResponse.json({ error: "পাতাটি রিফ্রেশ করে আবার চেষ্টা করুন।" }, { status: 400 });
    }
    const update = await prisma.portalSettings.updateMany({
      where: { id: 1, revision },
      data: { ...accounts, ...qard, installmentStartDay, installmentEndDay, revision: { increment: 1 } },
    });
    return update.count
      ? NextResponse.json({ revision: revision + 1 })
      : NextResponse.json({ error: "সেটিংস অন্য জায়গা থেকে বদলানো হয়েছে। সর্বশেষ তথ্য দেখতে পাতাটি রিফ্রেশ করুন।" }, { status: 409 });
  } catch (error) {
    console.error("Portal settings update failed:", error);
    return NextResponse.json({ error: "সেটিংস সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}
