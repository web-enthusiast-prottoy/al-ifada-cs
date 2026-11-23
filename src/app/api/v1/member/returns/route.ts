import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    if (user.role !== "MEMBER" || !["ACTIVE", "PENDING"].includes(user.status)) return NextResponse.json({ error: "সদস্য অ্যাক্সেস প্রয়োজন।" }, { status: 403 });

    const credits = await prisma.memberProfitCredit.findMany({
      where: { memberId: user.id },
      include: {
        distribution: true,
      },
      orderBy: { creditedAt: "desc" },
    });

    const totalProfitEarned = credits.reduce((acc, curr) => acc + curr.profitAmount, 0);

    // Get current total invested capital
    const latestEntry = await prisma.passbookEntry.findFirst({
      where: { memberId: user.id },
      orderBy: { entryDate: "desc" },
    });
    const currentCapital = latestEntry ? latestEntry.runningBalance : 0;

    const returnOnSpent =
      currentCapital > 0 ? ((totalProfitEarned / currentCapital) * 100).toFixed(2) : "0.00";

    return NextResponse.json({
      success: true,
      fundType: user.fundType,
      activeShares: user.activeShares,
      currentCapital,
      totalProfitEarned,
      returnOnSpent,
      history: credits,
    });
  } catch (error) {
    console.error("Returns API error:", error);
    return NextResponse.json({ error: "মুনাফা বিবরণী লোড ব্যর্থ।" }, { status: 500 });
  }
}
