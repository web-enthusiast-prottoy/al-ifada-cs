import { NextResponse } from "next/server";
import { getMemberPassbook } from "@/lib/member-dashboard";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    if (user.role !== "MEMBER" || !["ACTIVE", "PENDING"].includes(user.status)) return NextResponse.json({ error: "সদস্য অ্যাক্সেস প্রয়োজন।" }, { status: 403 });

    const withdrawalsOnly = new URL(request.url).searchParams.get("withdrawals") === "1";
    const entries = await getMemberPassbook(user.id, withdrawalsOnly);

    return NextResponse.json({
      success: true,
      passbookNumber: user.passbookNumber,
      member: {
        name: user.fullName,
        memberId: user.memberId,
        shares: user.activeShares,
        fundType: user.fundType,
      },
      entries,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Passbook API error:", error);
    return NextResponse.json({ error: "পাস-বই লোড করা যায়নি।" }, { status: 500 });
  }
}
