import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { qardEligibility } from "@/lib/qard";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "অননুমোদিত। অনুগ্রহ করে লগইন করুন।" }, { status: 401 });
    }
    if (user.role !== "MEMBER") {
      return NextResponse.json({ error: "সদস্য অ্যাক্সেস নেই।" }, { status: 403 });
    }
    if (user.status !== "ACTIVE" && user.status !== "PENDING") {
      return NextResponse.json({ success: true, member: user, access: user.status });
    }

    // 1. Calculate Total Verified Savings from Passbook entries
    const latestPassbookEntry = await prisma.passbookEntry.findFirst({
      where: { memberId: user.id },
      orderBy: { entryDate: "desc" },
    });
    const totalAccumulatedSavings = latestPassbookEntry ? latestPassbookEntry.runningBalance : 0;

    // 2. Check current month's payment status (e.g. 2026-11)
    const currentYearMonth = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit",
    }).format(new Date());
    const currentMonthPayments = await prisma.payment.findMany({
      where: {
        memberId: user.id,
        installmentMonth: currentYearMonth,
        paymentType: "MONTHLY_INSTALLMENT",
      },
      orderBy: { submittedAt: "desc" },
    });

    const paidPoisha = currentMonthPayments
      .filter((payment) => payment.status === "VERIFIED")
      .reduce((sum, payment) => sum + Math.round(payment.amount * 100), 0);
    const pendingPoisha = currentMonthPayments
      .filter((payment) => payment.status === "PENDING")
      .reduce((sum, payment) => sum + Math.round(payment.amount * 100), 0);
    const duePoisha = Math.max(0, Math.round(user.monthlyCommitment * 100) - paidPoisha);
    const currentMonthStatus = duePoisha === 0 ? "PAID" : pendingPoisha > 0 ? "PENDING"
      : paidPoisha > 0 ? "PARTIAL" : currentMonthPayments.some((payment) => payment.status === "REJECTED") ? "REJECTED" : "DUE";
    const currentMonthPayment = currentMonthPayments.find((payment) => {
      if (currentMonthStatus === "PENDING") return payment.status === "PENDING";
      if (currentMonthStatus === "PAID" || currentMonthStatus === "PARTIAL") return payment.status === "VERIFIED";
      return payment.status === "REJECTED";
    }) ?? null;

    // 3. Calculate Halal Profit Earned (for Investment Fund)
    const profitCredits = await prisma.memberProfitCredit.findMany({
      where: { memberId: user.id },
    });
    const totalProfitEarned = profitCredits.reduce((sum, item) => sum + item.profitAmount, 0);

    // Return on Spent (ROS) / Yield
    const returnOnSpentPercent =
      totalAccumulatedSavings > 0
        ? ((totalProfitEarned / totalAccumulatedSavings) * 100).toFixed(1)
        : "0.0";

    return NextResponse.json({
      success: true,
      member: user,
      metrics: {
        totalAccumulatedSavings,
        activeShares: user.activeShares,
        monthlyCommitment: user.monthlyCommitment,
        currentMonthStatus,
        currentMonthPayment,
        currentYearMonth,
        currentMonthPaidAmount: paidPoisha / 100,
        currentMonthPendingAmount: pendingPoisha / 100,
        currentMonthDueAmount: duePoisha / 100,
        totalProfitEarned,
        returnOnSpentPercent,
        qardStatus: qardEligibility(user, totalAccumulatedSavings),
      },
    });
  } catch (error) {
    console.error("Member dashboard API error:", error);
    return NextResponse.json({ error: "ড্যাশবোর্ড তথ্য লোড করতে ব্যর্থ।" }, { status: 500 });
  }
}
