import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { getMemberPayments, memberPaymentView } from "@/lib/member-payments";
import { hasObject } from "@/lib/object-storage";
import { configuredReceivingAccountScope, isOwnedPaymentSlip, isPaymentReference, isTransferMethod, parsePaymentAmount, paymentReferenceKey } from "@/lib/payment-reconciliation";
import { getPortalSettings } from "@/lib/portal-settings";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    if (user.role !== "MEMBER" || !["ACTIVE", "PENDING"].includes(user.status)) return NextResponse.json({ error: "সদস্য অ্যাক্সেস প্রয়োজন।" }, { status: 403 });

    const legacyStatus = new URL(request.url).searchParams.get("statusVersion") !== "2";
    return NextResponse.json(await getMemberPayments(user, legacyStatus), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Get payments error:", error);
    return NextResponse.json({ error: "পেমেন্ট তালিকা লোড ব্যর্থ।" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    if (user.role !== "MEMBER" || user.status !== "ACTIVE") {
      return NextResponse.json({ error: "জমার তথ্য দিতে সদস্যপদ সক্রিয় হতে হবে।" }, { status: 403 });
    }
    const body = await request.json().catch(() => null);
    const month = typeof body?.installmentMonth === "string" ? body.installmentMonth.trim() : "";
    const method = typeof body?.paymentMethod === "string" ? body.paymentMethod.trim() : "";
    const reference = typeof body?.transactionId === "string" ? body.transactionId.trim() : "";
    const referenceKey = paymentReferenceKey(reference);
    const sender = typeof body?.senderAccount === "string" ? body.senderAccount.trim() : "";
    const slip = typeof body?.slipImageUrl === "string" ? body.slipImageUrl.trim() : "";
    const amount = parsePaymentAmount(body?.amount);
    const revision = body?.receivingAccountRevision;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !isTransferMethod(method) || !amount
      || reference.length > 100 || !isPaymentReference(referenceKey) || sender.length > 100
      || (revision !== undefined && (!Number.isSafeInteger(revision) || revision < 0))) {
      return NextResponse.json({ error: "মাস, টাকার পরিমাণ, মাধ্যম এবং ট্রানজেকশন নম্বর সঠিকভাবে দিন।" }, { status: 400 });
    }
    if (slip && (!isOwnedPaymentSlip(slip, user.id) || !(await hasObject(slip)))) {
      return NextResponse.json({ error: "আপনার পেমেন্ট স্লিপটি আবার আপলোড করুন।" }, { status: 400 });
    }

    // Older clients may have displayed a receiving account that has since changed.
    const settings = revision === undefined ? null : await getPortalSettings();
    if (settings && settings.receivingRevision !== revision) {
      return NextResponse.json({ error: "প্রাপকের তথ্য পরিবর্তন হয়েছে। পাতা হালনাগাদ করুন। টাকা পাঠিয়ে থাকলে সমিতির কার্যালয়ে যোগাযোগ করুন।" }, { status: 409 });
    }
    const scope = settings ? configuredReceivingAccountScope(method, settings) : null;
    const existing = await prisma.payment.findFirst({
      where: { memberId: user.id, paymentMethod: method, referenceKey, OR: [{ receivingAccountScope: scope }, { receivingAccountScope: null }] },
      select: { id: true },
    });
    if (existing) return NextResponse.json({ error: "এই ট্রানজেকশন নম্বর আগে জমা দেওয়া হয়েছে।" }, { status: 409 });
    const payment = await prisma.payment.create({
      data: {
        memberId: user.id,
        installmentMonth: month,
        amount,
        paymentMethod: method,
        transactionId: reference,
        referenceKey,
        receivingAccountScope: scope,
        senderAccount: sender || null,
        slipImageUrl: slip || null,
        status: "PENDING",
      },
    });
    return NextResponse.json({ success: true, payment: memberPaymentView(payment) }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "এই ট্রানজেকশন নম্বর আগে জমা দেওয়া হয়েছে।" }, { status: 409 });
    }
    console.error("Submit payment error:", error);
    return NextResponse.json({ error: "জমার তথ্য সংরক্ষণ করা যায়নি।" }, { status: 500 });
  }
}
