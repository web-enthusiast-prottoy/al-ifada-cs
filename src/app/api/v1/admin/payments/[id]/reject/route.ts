import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { isDatabaseError, runLedgerTransaction } from "@/lib/ledger-transaction";
import { memberPaymentView } from "@/lib/member-payments";
import { PaymentDecisionError } from "@/lib/payment-reconciliation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (!admin || admin.status !== "ACTIVE" || (admin.role !== "ADMIN" && admin.role !== "MANAGER")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস।" }, { status: 403 });
    }
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    if (reason.length > 500) return NextResponse.json({ error: "বাতিলের কারণ ৫০০ অক্ষরের মধ্যে লিখুন।" }, { status: 400 });

    const rejectionReason = reason || "লেনদেন যাচাই করা সম্ভব হয়নি বা তথ্যে অমিল রয়েছে।";
    const payment = await runLedgerTransaction(async (tx) => {
      const current = await tx.payment.findUnique({ where: { id }, select: { status: true } });
      if (!current) throw new PaymentDecisionError(404, "পেমেন্ট পাওয়া যায়নি।");
      if (current.status !== "PENDING") throw new PaymentDecisionError(409, "শুধু যাচাইয়ের অপেক্ষায় থাকা পেমেন্ট বাতিল করা যাবে।");
      const updated = await tx.payment.update({
        where: { id, status: "PENDING" },
        data: { status: "REJECTED", rejectionReason, verifiedById: admin.id, verifiedAt: new Date() },
      });
      await tx.auditEvent.create({
        data: { actorId: admin.id, action: "PAYMENT_REJECTED", targetType: "PAYMENT", targetId: id, details: { reason: rejectionReason } },
      });
      return updated;
    });
    return NextResponse.json({
      success: true,
      message: "পেমেন্টটি বাতিল করা হয়েছে। কারণ সদস্যের ড্যাশবোর্ডে প্রদর্শিত হবে।",
      payment: memberPaymentView(payment),
    });
  } catch (error) {
    if (error instanceof PaymentDecisionError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (isDatabaseError(error, "P1008", "P2028", "P2034", "P2025")) {
      return NextResponse.json({ error: "লেনদেনটি পরিবর্তন হয়েছে। তালিকা হালনাগাদ করে আবার চেষ্টা করুন।" }, { status: 409 });
    }
    console.error("Payment reject error:", error);
    return NextResponse.json({ error: "পেমেন্ট বাতিলে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
