import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "অননুমোদিত। অনুগ্রহ করে লগইন করুন।" }, { status: 401 });
    }

    // 1. Calculate Total Verified Savings from Passbook entries
    const latestPassbookEntry = await prisma.passbookEntry.findFirst({
      where: { memberId: user.id },
      orderBy: { entryDate: "desc" },
    });
    const totalAccumulatedSavings = latestPassbookEntry ? latestPassbookEntry.runningBalance : 0;

    // 2. Check current month's payment status (e.g. 2026-11)
    const currentYearMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"
    const currentMonthPayment = await prisma.payment.findFirst({
      where: {
        memberId: user.id,
        installmentMonth: currentYearMonth,
      },
      orderBy: { submittedAt: "desc" },
    });

    let currentMonthStatus: "PAID" | "PENDING" | "DUE" = "DUE";
    if (currentMonthPayment) {
      if (currentMonthPayment.status === "VERIFIED") currentMonthStatus = "PAID";
      else if (currentMonthPayment.status === "PENDING") currentMonthStatus = "PENDING";
    }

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
    const isQardEligible = monthsActive >= 12;
    const maxQardAmount = totalAccumulatedSavings * 0.5; // Up to 50%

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
