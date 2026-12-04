import { NextResponse } from "next/server";
import { allowsWebOrigin, getAuthenticatedUser } from "@/lib/auth";
import { decideWithdrawal, parseWithdrawalDecision, withdrawalIdPattern } from "@/lib/withdrawals";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (admin?.role !== "ADMIN" || admin.status !== "ACTIVE" || !allowsWebOrigin(request)) {
      return json({ error: "শুধু সক্রিয় অ্যাডমিন আবেদন পর্যালোচনা করতে পারবেন।" }, 403);
    }
    const { id } = await params;
    if (!withdrawalIdPattern.test(id)) return json({ error: "আবেদন নির্বাচন করুন।" }, 400);
    const input = await request.json().catch(() => null);
    const decision = parseWithdrawalDecision(input && typeof input === "object" ? input : {});
    if ("error" in decision) return json({ error: decision.error }, decision.status);
    const result = await decideWithdrawal(id, admin.id, decision);
    if (result) return json({ error: result.error }, result.status);
    return json({ success: true });
  } catch (error) {
    console.error("Withdrawal decision error:", error);
    return json({ error: "পর্যালোচনার তথ্য সংরক্ষণ করা যায়নি।" }, 500);
  }
}
