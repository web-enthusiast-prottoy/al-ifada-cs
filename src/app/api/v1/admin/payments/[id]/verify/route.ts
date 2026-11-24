import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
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

    const result = await prisma.$transaction(async (tx) => {
      const verifiedAt = new Date();
      const update = await tx.payment.updateMany({
        where: { id: paymentId, status: "PENDING" },
        data: {
          status: "VERIFIED",
          verifiedById: admin.id,
          verifiedAt,
        },
      });
      const payment = await tx.payment.findUnique({ where: { id: paymentId } });
      if (!payment) return { httpStatus: 404, error: "পেমেন্ট রেকর্ড পাওয়া যায়নি।" } as const;
      if (!update.count) return { httpStatus: 409, error: "শুধু যাচাইয়ের অপেক্ষায় থাকা পেমেন্ট অনুমোদন করা যাবে।" } as const;

      const latestEntry = await tx.passbookEntry.findFirst({
        where: { memberId: payment.memberId },
        orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      });
      const previousPoisha = Math.round((latestEntry?.runningBalance ?? 0) * 100);
      const depositPoisha = Math.round(payment.amount * 100);
      const entryDate = new Date(Math.max(verifiedAt.getTime(), (latestEntry?.entryDate.getTime() ?? 0) + 1));
      const passbookEntry = await tx.passbookEntry.create({
        data: {
          memberId: payment.memberId,
          paymentId: payment.id,
          entryDate,
          particulars: `${payment.installmentMonth} কিস্তি জমা (${payment.paymentMethod} - ${payment.transactionId || "ক্যাশ"})`,
          depositAmount: depositPoisha / 100,
          withdrawalAmount: 0,
          runningBalance: (previousPoisha + depositPoisha) / 100,
          signatureHash: `SIG-ACS-${entryDate.getTime()}-${admin.memberId}`,
        },
      });
      return { payment, passbookEntry };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if ("httpStatus" in result) {
      return NextResponse.json({ error: result.error }, { status: result.httpStatus });
    }

    return NextResponse.json({
      success: true,
      message: "পেমেন্ট অনুমোদিত হয়েছে এবং পাস-বইয়ে সফলভাবে ক্রেডিট হয়েছে।",
      payment: result.payment,
      passbookEntry: result.passbookEntry,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P1008", "P2028", "P2034"].includes(error.code)) {
      return NextResponse.json({ error: "আরেকটি লেনদেন প্রক্রিয়াধীন। আবার চেষ্টা করুন।" }, { status: 409 });
    }
    console.error("Payment verify error:", error);
    return NextResponse.json({ error: "অনুমোদনে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
