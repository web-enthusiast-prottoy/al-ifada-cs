import { NextResponse } from "next/server";
import { getAdminMetrics } from "@/lib/admin-metrics";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (user?.status !== "ACTIVE" || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাডমিন অ্যাক্সেস।" }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      viewerRole: user.role,
      metrics: await getAdminMetrics(),
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Admin metrics API error:", error);
    return NextResponse.json({ error: "অ্যাডমিন মেট্রিক্স লোড ব্যর্থ।" }, { status: 500 });
  }
}
