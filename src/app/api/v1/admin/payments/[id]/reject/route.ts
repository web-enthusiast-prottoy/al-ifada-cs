import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (!admin || admin.status !== "ACTIVE" || (admin.role !== "ADMIN" && admin.role !== "MANAGER")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস।" }, { status: 403 });
    }

    const { id: paymentId } = await params;
    const body = await request.json().catch(() => ({}));
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    if (reason.length > 500) {
      return NextResponse.json({ error: "বাতিলের কারণ ৫০০ অক্ষরের মধ্যে লিখুন।" }, { status: 400 });
    }
    const rejectionReason = reason || "লেনদেন যাচাই করা সম্ভব হয়নি বা তথ্যে অমিল রয়েছে।";
    const result = await prisma.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: {
        status: "REJECTED",
        rejectionReason,
        verifiedById: admin.id,
        verifiedAt: new Date(),
      },
    });
    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      return NextResponse.json({ error: "পেমেন্ট পাওয়া যায়নি।" }, { status: 404 });
    }
    if (!result.count) {
      return NextResponse.json({ error: "শুধু যাচাইয়ের অপেক্ষায় থাকা পেমেন্ট বাতিল করা যাবে।" }, { status: 409 });
    }

    return NextResponse.json({
      success: true,
      message: "পেমেন্টটি বাতিল করা হয়েছে। কারণ সদস্যের ড্যাশবোর্ডে প্রদর্শিত হবে।",
      payment,
    });
  } catch (error) {
    console.error("Payment reject error:", error);
    return NextResponse.json({ error: "পেমেন্ট বাতিলে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
