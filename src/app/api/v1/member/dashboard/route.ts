import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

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
      },
      orderBy: { submittedAt: "desc" },
    });

    const currentMonthPayment = currentMonthPayments.find((payment) => payment.status === "VERIFIED")
      ?? currentMonthPayments.find((payment) => payment.status === "PENDING")
      ?? currentMonthPayments[0] ?? null;
    const currentMonthStatus = currentMonthPayment?.status === "VERIFIED" ? "PAID"
      : currentMonthPayment?.status === "PENDING" ? "PENDING"
      : currentMonthPayment?.status === "REJECTED" ? "REJECTED" : "DUE";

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

    // 4. Qard Hasan Eligibility: Requires 1 year tenure
    const joinDate = new Date(user.joinedDate);
    const now = new Date();
    const monthsActive = Math.max(
      0,
      (now.getFullYear() - joinDate.getFullYear()) * 12 + (now.getMonth() - joinDate.getMonth())
    );
    const isQardEligible = user.fundType === "SAVINGS" && monthsActive >= 12;
    const maxQardAmount = user.fundType === "SAVINGS" ? totalAccumulatedSavings * 0.5 : 0;

    return NextResponse.json({
      success: true,
      member: user,
      metrics: {
        totalAccumulatedSavings,
        activeShares: user.activeShares,
        monthlyCommitment: user.monthlyCommitment,
        currentMonthStatus,
        currentMonthPayment,
        totalProfitEarned,
        returnOnSpentPercent,
        qardStatus: {
          isEligible: isQardEligible,
          monthsActive,
          monthsRequired: 12,
          maxBorrowingLimit: maxQardAmount,
        },
      },
    });
  } catch (error) {
    console.error("Member dashboard API error:", error);
    return NextResponse.json({ error: "ড্যাশবোর্ড তথ্য লোড করতে ব্যর্থ।" }, { status: 500 });
  }
}
