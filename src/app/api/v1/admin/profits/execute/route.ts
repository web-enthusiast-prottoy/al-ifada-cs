import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (!admin || admin.role !== "ADMIN" || admin.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "শুধুমাত্র পরিচালনা পর্ষদ ও চেয়ারম্যান লভ্যাংশ বণ্টন কার্যকর করতে পারেন।" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { cycleName, totalGrossProfit } = body;

    const parsedGrossProfit = parseFloat(totalGrossProfit);
    if (!parsedGrossProfit || parsedGrossProfit <= 0) {
      return NextResponse.json({ error: "সঠিক মোট অর্জিত মুনাফার পরিমাণ লিখুন।" }, { status: 400 });
    }

    // 1. Strict 40/60 Shariah distribution formula
    const devFundCut40 = parsedGrossProfit * 0.4; // 40% Development/Management
    const distributablePool60 = parsedGrossProfit * 0.6; // 60% Distributable Pool

    // 2. Find all active Investment Fund shareholders
    const eligibleMembers = await prisma.user.findMany({
      where: {
        role: "MEMBER",
        fundType: "INVESTMENT",
        status: "ACTIVE",
      },
      select: {
        id: true,
        memberId: true,
        fullName: true,
        activeShares: true,
      },
    });

    const totalEligibleShares = eligibleMembers.reduce((sum, m) => sum + m.activeShares, 0);

    if (totalEligibleShares === 0) {
      return NextResponse.json(
        { error: "কোন সক্রিয় ইনভেস্টমেন্ট শেয়ারহোল্ডার পাওয়া যায়নি।" },
        { status: 400 }
      );
    }

    const profitPerShare = distributablePool60 / totalEligibleShares;

    // 3. Execute in database transaction
    const result = await prisma.$transaction(async (tx) => {
      const distribution = await tx.profitDistribution.create({
        data: {
          cycleName: cycleName || `ব্যবসায়িক লভ্যাংশ বণ্টন - ${new Date().toLocaleDateString("bn-BD")}`,
          cycleEndDate: new Date(),
          totalGrossProfit: parsedGrossProfit,
          devFundCut40,
          distributablePool60,
          totalEligibleShares,
          profitPerShare,
          executedById: admin.id,
        },
      });

      const credits = [];
      for (const m of eligibleMembers) {
        const memberProfit = m.activeShares * profitPerShare;
        const credit = await tx.memberProfitCredit.create({
          data: {
            distributionId: distribution.id,
            memberId: m.id,
            shareCount: m.activeShares,
            profitAmount: memberProfit,
          },
        });
        credits.push({
          memberId: m.memberId,
          name: m.fullName,
          shares: m.activeShares,
          profitAmount: memberProfit,
        });
      }

      return { distribution, credits };
    });

    return NextResponse.json({
      success: true,
      message: "৪০/৬০ নীতি অনুসারে লভ্যাংশ সফলভাবে বণ্টন ও সদস্যদের অ্যাকাউন্টে ক্রেডিট হয়েছে।",
      summary: {
        cycleName: result.distribution.cycleName,
        totalGrossProfit: parsedGrossProfit,
        devFundCut40,
        distributablePool60,
        totalEligibleShares,
        profitPerShare,
        memberCount: eligibleMembers.length,
        credits: result.credits,
      },
    });
  } catch (error) {
    console.error("Execute profit distribution error:", error);
    return NextResponse.json({ error: "মুনাফা বণ্টন প্রক্রিয়ায় ত্রুটি হয়েছে।" }, { status: 500 });
  }
}
