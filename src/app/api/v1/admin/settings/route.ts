import { NextResponse } from "next/server";
import { allowsWebOrigin, getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { qardOptions } from "@/lib/qard";
import { getPortalSettings } from "@/lib/portal-settings";
import { changedReceivingFields, readReceivingAccounts, receivingAccountFields } from "@/lib/receiving-accounts";

export async function PATCH(request: Request) {
  try {
    if (!allowsWebOrigin(request)) return NextResponse.json({ error: "এই অনুরোধটি অনুমোদিত নয়।" }, { status: 403 });
    const user = await getAuthenticatedUser(request);
    if (user?.role !== "ADMIN" || user.status !== "ACTIVE") {
      return NextResponse.json({ error: "কেবল সক্রিয় অ্যাডমিন এই সেটিংস পরিবর্তন করতে পারবেন।" }, { status: 403 });
    }
    const form = await request.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "সেটিংসের তথ্য সঠিকভাবে দিন।" }, { status: 400 });
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const accounts = readReceivingAccounts(Object.fromEntries(receivingAccountFields.map(([name]) => [name, form.get(name)])), false);
    if (!accounts) {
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
    await getPortalSettings();
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.portalSettings.findUniqueOrThrow({ where: { id: 1 } });
      if (current.revision !== revision) return "stale";
      const fields = changedReceivingFields(current, accounts);
      if (fields.length && !readReceivingAccounts(accounts)) return "invalid";
      if (fields.length && await tx.receivingAccountChange.findFirst({
        where: { expectedRevision: current.receivingRevision, status: "PENDING" }, select: { id: true },
      })) return "pending";

      const update = await tx.portalSettings.updateMany({
        where: { id: 1, revision },
        data: { ...qard, installmentStartDay, installmentEndDay, revision: { increment: 1 } },
      });
      if (!update.count) return "stale";
      if (!fields.length) return "saved";
      const proposal = await tx.receivingAccountChange.create({
        data: { requestedById: user.id, expectedRevision: current.receivingRevision, proposedAccounts: accounts },
        select: { id: true },
      });
      await tx.auditEvent.create({
        data: { actorId: user.id, action: "RECEIVING_ACCOUNTS_PROPOSED", targetType: "RECEIVING_ACCOUNT_CHANGE",
          targetId: proposal.id, details: { fields } },
      });
      return "requested";
    });
    if (result === "invalid") {
      return NextResponse.json({ error: "ব্যাংকের নাম, অ্যাকাউন্টের নাম এবং অ্যাকাউন্ট নম্বর একসঙ্গে দিন।" }, { status: 400 });
    }
    if (result === "stale") {
      return NextResponse.json({ error: "সেটিংস অন্য জায়গা থেকে বদলানো হয়েছে। সর্বশেষ তথ্য দেখতে পাতাটি রিফ্রেশ করুন।" }, { status: 409 });
    }
    if (result === "pending") {
      return NextResponse.json({ error: "পেমেন্ট গ্রহণের তথ্যের একটি আবেদন অপেক্ষায় আছে। আগে সেটির সিদ্ধান্ত দিন।" }, { status: 409 });
    }
    return NextResponse.json({ revision: revision + 1, receivingApprovalPending: result === "requested" });
  } catch {
    console.error("Portal settings update failed");
    return NextResponse.json({ error: "সেটিংস সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}
