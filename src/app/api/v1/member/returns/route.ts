import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMemberProfitHistory } from "@/lib/member-dashboard";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    if (user.role !== "MEMBER" || !["ACTIVE", "PENDING"].includes(user.status)) return NextResponse.json({ error: "সদস্য অ্যাক্সেস প্রয়োজন।" }, { status: 403 });

    const history = new URL(request.url).searchParams.get("history");
    const headers = { "Cache-Control": "private, no-store" };
    if (history === "preview" || history === "full") {
      const credits = await getMemberProfitHistory(user.id, history === "preview" ? 4 : undefined);
      return NextResponse.json({ history: credits }, { headers });
    }

    const [credits, latestEntry] = await Promise.all([
      prisma.memberProfitCredit.findMany({
        where: { memberId: user.id },
        include: { distribution: true },
        orderBy: { creditedAt: "desc" },
      }),
      prisma.passbookEntry.findFirst({
        where: { memberId: user.id },
        orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        select: { runningBalance: true },
      }),
    ]);
    const totalProfitEarned = credits.reduce((acc, curr) => acc + curr.profitAmount, 0);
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
    }, { headers });
  } catch (error) {
    console.error("Returns API error:", error);
    return NextResponse.json({ error: "মুনাফা বিবরণী লোড ব্যর্থ।" }, { status: 500 });
  }
}
