import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (admin?.role !== "ADMIN" || admin.status !== "ACTIVE") {
      return NextResponse.json({ error: "শুধু সক্রিয় অ্যাডমিন সিদ্ধান্ত দিতে পারবেন।" }, { status: 403 });
    }

    const { id } = await params;
    const input = await request.json().catch(() => null);
    const status = input?.status;
    const reason = typeof input?.reason === "string" ? input.reason.trim() : "";
    if ((status !== "APPROVED" && status !== "REJECTED") || (status === "REJECTED" && !reason)
      || reason.length > 500 || reason.includes("\0")) {
      return NextResponse.json({ error: "সিদ্ধান্ত ও প্রযোজ্য কারণ সঠিকভাবে দিন।" }, { status: 400 });
    }

    const result = await prisma.qardApplication.updateMany({
      where: { id, status: "PENDING" },
      data: { status, decidedAt: new Date(), decisionReason: status === "REJECTED" ? reason : null },
    });
    if (!result.count) {
      return NextResponse.json({ error: "আবেদনটি আর সিদ্ধান্তের অপেক্ষায় নেই। তালিকা হালনাগাদ করুন।" }, { status: 409 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Qard decision error:", error);
    return NextResponse.json({ error: "সিদ্ধান্ত সংরক্ষণ করা যায়নি।" }, { status: 500 });
  }
}
