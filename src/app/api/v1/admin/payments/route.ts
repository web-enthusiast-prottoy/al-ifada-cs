import { NextResponse } from "next/server";
import { getAdminPayments } from "@/lib/admin-payments";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (user?.status !== "ACTIVE" || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস।" }, { status: 403 });
    }

    return NextResponse.json(
      await getAdminPayments(new URL(request.url).searchParams),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Admin payments list error:", error);
    return NextResponse.json({ error: "কিস্তির তালিকা লোড করা যায়নি।" }, { status: 500 });
  }
}
