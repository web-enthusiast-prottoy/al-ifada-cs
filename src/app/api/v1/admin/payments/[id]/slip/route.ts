import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getSignedObjectUrl, hasObject } from "@/lib/object-storage";
import { isOwnedPaymentSlip } from "@/lib/payment-reconciliation";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthenticatedUser(request);
    if (user?.status !== "ACTIVE" || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস।" }, { status: 403 });
    }
    const { id } = await params;
    const payment = await prisma.payment.findUnique({
      where: { id },
      select: { slipImageUrl: true, memberId: true },
    });
    const key = payment?.slipImageUrl;
    if (!key || !isOwnedPaymentSlip(key, payment.memberId) || !(await hasObject(key))) {
      return NextResponse.json({ error: "পেমেন্ট স্লিপ পাওয়া যায়নি।" }, { status: 404 });
    }
    const url = await getSignedObjectUrl(key, 60, `payment-slip.${key.split(".").at(-1)}`);
    return NextResponse.redirect(url, {
      status: 307,
      headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
    });
  } catch (error) {
    console.error("Payment slip download error:", error);
    return NextResponse.json({ error: "পেমেন্ট স্লিপ খোলা যায়নি।" }, { status: 500 });
  }
}
