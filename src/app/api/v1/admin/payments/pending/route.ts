import { NextResponse } from "next/server";
import { memberPaymentView } from "@/lib/member-payments";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.status !== "ACTIVE" || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস।" }, { status: 403 });
    }

    const pendingPayments = await prisma.payment.findMany({
      where: { status: "PENDING" },
      include: {
        member: {
          select: {
            id: true,
            memberId: true,
            fullName: true,
            phone: true,
            passbookNumber: true,
            activeShares: true,
            fundType: true,
          },
        },
      },
      orderBy: { submittedAt: "asc" },
    });

    return NextResponse.json({
      success: true,
      pendingPayments: pendingPayments.map(({ member, ...payment }) => ({ ...memberPaymentView(payment), member })),
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Pending payments error:", error);
    return NextResponse.json({ error: "পেমেন্ট তালিকা লোড ব্যর্থ।" }, { status: 500 });
  }
}
