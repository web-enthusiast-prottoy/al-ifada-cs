import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    }

    const payments = await prisma.payment.findMany({
      where: { memberId: user.id },
      orderBy: { submittedAt: "desc" },
    });

    return NextResponse.json({ success: true, payments });
  } catch (error) {
    console.error("Get payments error:", error);
    return NextResponse.json({ error: "পেমেন্ট তালিকা লোড ব্যর্থ।" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    }

    const body = await request.json();
    const {
      amount,
      installmentMonth,
      paymentMethod,
      transactionId,
      senderAccount,
      paymentType,
      slipImageUrl,
    } = body;

    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      return NextResponse.json({ error: "সঠিক টাকার পরিমাণ প্রদান করুন।" }, { status: 400 });
    }

    const currentYearMonth = installmentMonth || new Date().toISOString().slice(0, 7);

    const payment = await prisma.payment.create({
      data: {
        memberId: user.id,
        installmentMonth: currentYearMonth,
        amount: parsedAmount,
        paymentType: paymentType || "MONTHLY_INSTALLMENT",
        paymentMethod: paymentMethod || "BKASH",
        transactionId: transactionId ? transactionId.trim() : null,
        senderAccount: senderAccount ? senderAccount.trim() : null,
        slipImageUrl: slipImageUrl || null,
        status: "PENDING",
      },
    });

    return NextResponse.json({
      success: true,
      message: "পেমেন্ট সফলভাবে জমা হয়েছে। অ্যাডমিন ভেরিফিকেশন সাপেক্ষে পাস-বইয়ে যুক্ত হবে।",
      payment,
    });
  } catch (error) {
    console.error("Submit payment error:", error);
    return NextResponse.json({ error: "পেমেন্ট জমাদানে সমস্যা হয়েছে।" }, { status: 500 });
  }
}
