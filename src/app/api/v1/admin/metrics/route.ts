import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.status !== "ACTIVE" || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাডমিন অ্যাক্সেস।" }, { status: 403 });
    }

    // 1. Total Members
    const totalMembers = await prisma.user.count({ where: { role: "MEMBER", status: "ACTIVE" } });
    const investmentMembers = await prisma.user.count({
      where: { role: "MEMBER", status: "ACTIVE", fundType: "INVESTMENT" },
    });
    const savingsMembers = await prisma.user.count({
      where: { role: "MEMBER", status: "ACTIVE", fundType: "SAVINGS" },
    });

    // 2. Pending Payments Queue
    const pendingPaymentsCount = await prisma.payment.count({
      where: { status: "PENDING" },
    });

    // 3. Total AUM (Sum of all latest passbook balances)
    const members = await prisma.user.findMany({
      where: { role: "MEMBER", status: "ACTIVE" },
      select: { id: true, activeShares: true },
    });

    let totalAUM = 0;
    let totalShares = 0;
    for (const m of members) {
      totalShares += m.activeShares;
      const latest = await prisma.passbookEntry.findFirst({
        where: { memberId: m.id },
        orderBy: { entryDate: "desc" },
      });
      if (latest) totalAUM += latest.runningBalance;
    }

    // 4. Current Month Collection (1st - 10th window)
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthlyExpected = totalShares * 1000;
    const currentMonthCollectedPayments = await prisma.payment.findMany({
      where: {
        installmentMonth: currentMonth,
        status: "VERIFIED",
      },
      select: { amount: true },
    });
    const currentMonthCollected = currentMonthCollectedPayments.reduce(
      (sum, p) => sum + p.amount,
      0
    );
    const collectionRate =
      monthlyExpected > 0 ? Math.round((currentMonthCollected / monthlyExpected) * 100) : 0;

    // 5. Active Shariah Business Deployments
    const businesses = await prisma.businessInvestment.findMany({
      where: { status: "ACTIVE" },
    });
    const totalBusinessCapital = businesses.reduce((acc, b) => acc + b.capitalInvested, 0);

    return NextResponse.json({
      success: true,
      viewerRole: user.role,
      metrics: {
        totalAUM,
        totalMembers,
        investmentMembers,
        savingsMembers,
        totalShares,
        pendingPaymentsCount,
        monthlyExpected,
        currentMonthCollected,
        collectionRate,
        totalBusinessCapital,
      },
    });
  } catch (error) {
    console.error("Admin metrics API error:", error);
    return NextResponse.json({ error: "অ্যাডমিন মেট্রিক্স লোড ব্যর্থ।" }, { status: 500 });
  }
}
