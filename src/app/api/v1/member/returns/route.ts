import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMemberProfitHistory } from "@/lib/member-dashboard";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    if (user.role !== "MEMBER" || !["ACTIVE", "PENDING"].includes(user.status)) return NextResponse.json({ error: "সদস্য অ্যাক্সেস প্রয়োজন।" }, { status: 403 });

    const historyMode = new URL(request.url).searchParams.get("history");
    const headers = { "Cache-Control": "private, no-store" };
    if (historyMode === "preview" || historyMode === "full") {
      const credits = await getMemberProfitHistory(user.id, historyMode === "preview" ? 4 : undefined);
      return NextResponse.json({ history: credits.map((credit) => ({ ...credit, profitAmount: Number(credit.profitAmount) })) }, { headers });
    }

    const [credits, latestEntry] = await Promise.all([
      prisma.memberProfitCredit.findMany({
        where: { memberId: user.id },
        include: { distribution: true },
        orderBy: [{ creditedAt: "desc" }, { id: "desc" }],
      }),
      prisma.passbookEntry.findFirst({
        where: { memberId: user.id },
        orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        select: { runningBalance: true },
      }),
    ]);
    const totalProfitEarned = credits.reduce((acc, credit) => acc.plus(credit.profitAmount), new Prisma.Decimal(0));
    const currentCapital = new Prisma.Decimal(latestEntry?.runningBalance ?? 0);
    const returnOnSpent =
      currentCapital.gt(0) ? totalProfitEarned.div(currentCapital).mul(100).toFixed(2) : "0.00";
    const history = credits.map((credit) => ({
      ...credit,
      profitAmount: Number(credit.profitAmount),
      distribution: {
        ...credit.distribution,
        totalGrossProfit: Number(credit.distribution.totalGrossProfit),
        devFundCut40: Number(credit.distribution.devFundCut40),
        distributablePool60: Number(credit.distribution.distributablePool60),
        profitPerShare: Number(credit.distribution.profitPerShare),
      },
    }));

    return NextResponse.json({
      success: true,
      fundType: user.fundType,
      activeShares: user.activeShares,
      currentCapital: currentCapital.toNumber(),
      totalProfitEarned: totalProfitEarned.toNumber(),
      returnOnSpent,
      history,
    }, { headers });
  } catch (error) {
    console.error("Returns API error:", error);
    return NextResponse.json({ error: "মুনাফা বিবরণী লোড ব্যর্থ।" }, { status: 500 });
  }
}
