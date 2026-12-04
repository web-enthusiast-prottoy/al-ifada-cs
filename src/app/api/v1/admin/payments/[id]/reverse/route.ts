import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { isDatabaseError, runLedgerTransaction } from "@/lib/ledger-transaction";
import { memberPaymentView } from "@/lib/member-payments";
import { PaymentDecisionError } from "@/lib/payment-reconciliation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (!admin || admin.status !== "ACTIVE" || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "কেবল অ্যাডমিন জমা সংশোধন করতে পারবেন।" }, { status: 403 });
    }
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    if (!reason || reason.length > 500) {
      return NextResponse.json({ error: "সংশোধনের কারণ ৫০০ অক্ষরের মধ্যে লিখুন।" }, { status: 400 });
    }

    const payment = await runLedgerTransaction(async (tx) => {
      const current = await tx.payment.findUnique({
        where: { id },
        include: { passbookEntry: true, member: { select: { fundType: true } } },
      });
      if (!current) throw new PaymentDecisionError(404, "পেমেন্ট পাওয়া যায়নি।");
      const credit = current.passbookEntry;
      if (current.status !== "VERIFIED" || !credit || !credit.depositAmount.gt(0)) {
        throw new PaymentDecisionError(409, "শুধু পাসবইয়ে থাকা অনুমোদিত জমা সংশোধন করা যাবে।");
      }

      const [latest, holds] = await Promise.all([
        tx.passbookEntry.findFirst({
          where: { memberId: current.memberId },
          orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        }),
        tx.withdrawalRequest.aggregate({
          where: { memberId: current.memberId, status: "APPROVED" },
          _sum: { amountPoisha: true },
        }),
      ]);
      const balance = latest?.runningBalance.minus(credit.depositAmount);
      if (!balance || balance.times(100).lt(holds._sum.amountPoisha ?? 0)) {
        throw new PaymentDecisionError(409, "পর্যাপ্ত ব্যালেন্স নেই বা টাকা উত্তোলনের জন্য সংরক্ষিত রয়েছে।");
      }

      const reversedAt = new Date();
      const updated = await tx.payment.update({
        where: { id, status: "VERIFIED" },
        data: { status: "REVERSED", reversedAt, reversalReason: reason },
      });
      const entryDate = new Date(Math.max(reversedAt.getTime(), (latest?.entryDate.getTime() ?? 0) + 1));
      const entry = await tx.passbookEntry.create({
        data: {
          memberId: current.memberId,
          reversalPaymentId: id,
          fundType: credit.fundType ?? current.member.fundType,
          entryDate,
          particulars: `${current.installmentMonth} কিস্তি জমা সংশোধন`,
          depositAmount: 0,
          withdrawalAmount: credit.depositAmount,
          runningBalance: balance,
          signatureHash: `SIG-ACS-${entryDate.getTime()}-${admin.memberId}`,
        },
      });
      await tx.auditEvent.create({
        data: {
          actorId: admin.id,
          action: "PAYMENT_REVERSED",
          targetType: "PAYMENT",
          targetId: id,
          details: { reason, amount: credit.depositAmount.toFixed(2), passbookEntryId: entry.id },
        },
      });
      return updated;
    });
    return NextResponse.json({ success: true, message: "পাসবইয়ে জমার সংশোধন যুক্ত হয়েছে।", payment: memberPaymentView(payment) });
  } catch (error) {
    if (error instanceof PaymentDecisionError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (isDatabaseError(error, "P1008", "P2028", "P2034", "P2025", "P2002")) {
      return NextResponse.json({ error: "লেনদেনটি পরিবর্তন হয়েছে। তালিকা হালনাগাদ করে আবার চেষ্টা করুন।" }, { status: 409 });
    }
    console.error("Payment reverse error:", error);
    return NextResponse.json({ error: "জমা সংশোধন করা যায়নি।" }, { status: 500 });
  }
}
