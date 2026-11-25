import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getMemberMetrics } from "@/lib/member-dashboard";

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

    return NextResponse.json({ success: true, member: user, metrics: await getMemberMetrics(user) },
      { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Member dashboard API error:", error);
    return NextResponse.json({ error: "ড্যাশবোর্ড তথ্য লোড করতে ব্যর্থ।" }, { status: 500 });
  }
}
