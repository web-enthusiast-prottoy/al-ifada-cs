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

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { member: true },
    });

    if (!payment) {
      return NextResponse.json({ error: "পেমেন্ট রেকর্ড পাওয়া যায়নি।" }, { status: 404 });
    }

    if (payment.status === "VERIFIED") {
      return NextResponse.json({ error: "এই পেমেন্টটি ইতিমধ্যে অনুমোদিত হয়েছে।" }, { status: 400 });
    }

    // 1. Get latest running balance for this member
    const latestEntry = await prisma.passbookEntry.findFirst({
      where: { memberId: payment.memberId },
      orderBy: { entryDate: "desc" },
    });

    const previousBalance = latestEntry ? latestEntry.runningBalance : 0;
    const newBalance = previousBalance + payment.amount;

    // 2. Generate verifiable signature hash
    const signatureHash = `SIG-ACS-${Date.now()}-${admin.memberId}`;

    // 3. Update payment & create passbook entry in transaction
    const [updatedPayment, passbookEntry] = await prisma.$transaction([
      prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: "VERIFIED",
          verifiedById: admin.id,
          verifiedAt: new Date(),
        },
      }),
      prisma.passbookEntry.create({
        data: {
          memberId: payment.memberId,
          paymentId: payment.id,
          entryDate: new Date(),
          particulars: `${payment.installmentMonth} কিস্তি জমা (${payment.paymentMethod} - ${payment.transactionId || "ক্যাশ"})`,
          depositAmount: payment.amount,
          withdrawalAmount: 0,
          runningBalance: newBalance,
          signatureHash,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "পেমেন্ট অনুমোদিত হয়েছে এবং পাস-বইয়ে সফলভাবে ক্রেডিট হয়েছে।",
      payment: updatedPayment,
      passbookEntry,
    });
  } catch (error) {
    console.error("Payment verify error:", error);
    return NextResponse.json({ error: "অনুমোদনে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
