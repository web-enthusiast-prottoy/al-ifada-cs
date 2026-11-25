import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { getPortalSettings } from "@/lib/portal-settings";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    if (user.role !== "MEMBER" || !["ACTIVE", "PENDING"].includes(user.status)) return NextResponse.json({ error: "সদস্য অ্যাক্সেস প্রয়োজন।" }, { status: 403 });

    const [payments, settings] = await Promise.all([
      prisma.payment.findMany({
        where: { memberId: user.id },
        orderBy: { submittedAt: "desc" },
      }),
      getPortalSettings(),
    ]);

    const receivingAccounts: Record<string, { label: string; value: string }[]> = {};
    if (user.status === "ACTIVE") {
      const mobileNumbers = {
        BKASH: settings.bkashNumber,
        NAGAD: settings.nagadNumber,
        ROCKET: settings.rocketNumber,
      };
      for (const [method, number] of Object.entries(mobileNumbers)) {
        const value = number?.trim();
        if (value) receivingAccounts[method] = [{ label: "নম্বর", value }];
      }

      const { bankName, bankAccountName: accountName, bankAccountNumber: accountNumber,
        bankBranch: branch, bankRoutingNumber: routingNumber } = settings;
      if (bankName && accountName && accountNumber) {
        receivingAccounts.BANK_TRANSFER = [
          { label: "ব্যাংকের নাম", value: bankName },
          { label: "অ্যাকাউন্টের নাম", value: accountName },
          { label: "অ্যাকাউন্ট নম্বর", value: accountNumber },
        ];
        if (branch) receivingAccounts.BANK_TRANSFER.push({ label: "শাখা", value: branch });
        if (routingNumber) receivingAccounts.BANK_TRANSFER.push({ label: "রাউটিং নম্বর", value: routingNumber });
      }
    }

    return NextResponse.json(
      { success: true, payments, receivingAccounts, installmentWindow: {
        startDay: settings.installmentStartDay,
        endDay: settings.installmentEndDay,
      } },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Get payments error:", error);
    return NextResponse.json({ error: "পেমেন্ট তালিকা লোড ব্যর্থ।" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
  if (user.role !== "MEMBER" || user.status !== "ACTIVE") {
    return NextResponse.json({ error: "জমার তথ্য দিতে আগে NID যাচাই সম্পন্ন করুন।" }, { status: 403 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "সঠিক পেমেন্ট তথ্য দিন।" }, { status: 400 });
  }
  const { installmentMonth, amount, paymentMethod, transactionId, senderAccount, slipImageUrl } = body;
  const month = typeof installmentMonth === "string" ? installmentMonth.trim() : "";
  const method = typeof paymentMethod === "string" ? paymentMethod.trim() : "";
  const reference = typeof transactionId === "string" ? transactionId.trim() : "";
  const sender = typeof senderAccount === "string" ? senderAccount.trim() : "";
  const slip = typeof slipImageUrl === "string" ? slipImageUrl.trim() : "";
  const value = typeof amount === "number" || typeof amount === "string" ? Number(amount) : NaN;
  const poisha = Math.round(value * 100);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !["BKASH", "NAGAD", "ROCKET", "BANK_TRANSFER"].includes(method)
    || !Number.isFinite(value) || poisha < 1 || value > 10000000 || value !== poisha / 100
    || reference.length < 4 || reference.length > 100 || sender.length > 100 || slip.length > 500) {
    return NextResponse.json({ error: "মাস, টাকার পরিমাণ, মাধ্যম এবং ট্রানজেকশন নম্বর সঠিকভাবে দিন।" }, { status: 400 });
  }
  const duplicate = await prisma.payment.findFirst({
    where: { memberId: user.id, paymentMethod: method, transactionId: reference },
  });
  if (duplicate) return NextResponse.json({ error: "এই ট্রানজেকশন নম্বর আগে জমা দেওয়া হয়েছে।" }, { status: 409 });
  try {
    const payment = await prisma.payment.create({
      data: {
        memberId: user.id,
        installmentMonth: month,
        amount: poisha / 100,
        paymentMethod: method,
        transactionId: reference,
        senderAccount: sender || null,
        slipImageUrl: slip || null,
        status: "PENDING",
      },
    });
    return NextResponse.json({ success: true, payment }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "এই ট্রানজেকশন নম্বর আগে জমা দেওয়া হয়েছে।" }, { status: 409 });
    }
    console.error("Submit payment error:", error);
    return NextResponse.json({ error: "জমার তথ্য সংরক্ষণ করা যায়নি।" }, { status: 500 });
  }
}
