import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { isDatabaseError, runLedgerTransaction } from "@/lib/ledger-transaction";
import { memberPaymentView } from "@/lib/member-payments";
import { isPaymentReference, parsePaymentAmount, paymentReferenceKey, paymentStatementDate, PaymentDecisionError, receivingAccountScope } from "@/lib/payment-reconciliation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (!admin || admin.status !== "ACTIVE" || (admin.role !== "ADMIN" && admin.role !== "MANAGER")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস।" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => null);
    const reference = typeof body?.statementReference === "string" ? body.statementReference : "";
    const reconciledReference = paymentReferenceKey(reference);
    const statementAmount = parsePaymentAmount(body?.statementAmount);
    const statementDate = paymentStatementDate(body?.statementDate);
    if (reference.length > 100 || !isPaymentReference(reconciledReference) || !statementAmount || !statementDate) {
      return NextResponse.json({ error: "স্টেটমেন্ট বা নগদ রসিদের তারিখ, রেফারেন্স ও পরিমাণ সঠিকভাবে দিন।" }, { status: 400 });
    }
    const account = typeof body?.receivingAccount === "string" ? body.receivingAccount.slice(0, 120) : "";
    const bankName = typeof body?.bankName === "string" ? body.bankName.slice(0, 120) : "";

    const { payment, passbookEntry } = await runLedgerTransaction(async (tx) => {
      const pending = await tx.payment.findUnique({ where: { id }, include: { member: { select: { fundType: true } } } });
      if (!pending) throw new PaymentDecisionError(404, "পেমেন্ট রেকর্ড পাওয়া যায়নি।");
      if (pending.status !== "PENDING") throw new PaymentDecisionError(409, "শুধু যাচাইয়ের অপেক্ষায় থাকা পেমেন্ট অনুমোদন করা যাবে।");
      const scope = pending.receivingAccountScope ?? receivingAccountScope(pending.paymentMethod, account, bankName);
      if (!scope) throw new PaymentDecisionError(422, "স্টেটমেন্ট থেকে সঠিক প্রাপক অ্যাকাউন্টের তথ্য দিন।");
      const claimedReference = pending.referenceKey ?? paymentReferenceKey(pending.transactionId ?? "");
      if (!statementAmount.eq(pending.amount)
        || (pending.paymentMethod !== "CASH" && claimedReference !== reconciledReference)) {
        throw new PaymentDecisionError(422, "স্টেটমেন্টের রেফারেন্স ও পরিমাণ জমার তথ্যের সঙ্গে মিলতে হবে।");
      }

      // An older credit without a proven receiving account could be the same transfer.
      const legacyPayment = await tx.payment.findFirst({
        where: {
          paymentMethod: pending.paymentMethod,
          receivingAccountScope: null,
          referenceKey: reconciledReference,
          status: { in: ["VERIFIED", "REVERSED"] },
        },
        select: { id: true },
      });
      if (legacyPayment) {
        throw new PaymentDecisionError(409, "একই রেফারেন্সের একটি পুরোনো জমা আছে। পর্যালোচনার জন্য কার্যালয়ে পাঠান।");
      }

      const verifiedAt = new Date();
      const updated = await tx.payment.update({
        where: { id, status: "PENDING" },
        data: {
          status: "VERIFIED", verifiedById: admin.id, verifiedAt, receivingAccountScope: scope,
          reconciledReference, referenceKey: reconciledReference, statementDate,
        },
      });
      const latestEntry = await tx.passbookEntry.findFirst({
        where: { memberId: pending.memberId },
        orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      });
      const entryDate = new Date(Math.max(verifiedAt.getTime(), (latestEntry?.entryDate.getTime() ?? 0) + 1));
      const entry = await tx.passbookEntry.create({
        data: {
          memberId: pending.memberId,
          paymentId: id,
          fundType: pending.member.fundType,
          entryDate,
          particulars: `${pending.installmentMonth} কিস্তি জমা (${pending.paymentMethod} - ${pending.transactionId || "ক্যাশ"})`,
          depositAmount: pending.amount,
          withdrawalAmount: 0,
          runningBalance: pending.amount.plus(latestEntry?.runningBalance ?? 0),
          signatureHash: `SIG-ACS-${entryDate.getTime()}-${admin.memberId}`,
        },
      });
      await tx.auditEvent.create({
        data: {
          actorId: admin.id,
          action: "PAYMENT_VERIFIED",
          targetType: "PAYMENT",
          targetId: id,
          details: { statementDate, reconciledReference, amount: statementAmount.toFixed(2), passbookEntryId: entry.id },
        },
      });
      return { payment: updated, passbookEntry: entry };
    });

    return NextResponse.json({
      success: true,
      message: "পেমেন্ট অনুমোদিত হয়েছে এবং পাস-বইয়ে সফলভাবে ক্রেডিট হয়েছে।",
      payment: memberPaymentView(payment),
      passbookEntry: {
        ...passbookEntry,
        depositAmount: Number(passbookEntry.depositAmount),
        withdrawalAmount: Number(passbookEntry.withdrawalAmount),
        runningBalance: Number(passbookEntry.runningBalance),
      },
    });
  } catch (error) {
    if (error instanceof PaymentDecisionError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (isDatabaseError(error, "P2002")) {
      return NextResponse.json({ error: "প্রাপকের স্টেটমেন্টে এই রেফারেন্সের জমা আগে অনুমোদিত হয়েছে।" }, { status: 409 });
    }
    if (isDatabaseError(error, "P1008", "P2028", "P2034", "P2025")) {
      return NextResponse.json({ error: "আরেকটি লেনদেন প্রক্রিয়াধীন। তালিকা হালনাগাদ করে আবার চেষ্টা করুন।" }, { status: 409 });
    }
    console.error("Payment verify error:", error);
    return NextResponse.json({ error: "অনুমোদনে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
