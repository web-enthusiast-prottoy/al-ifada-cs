import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    if (user.role !== "MEMBER" || !["ACTIVE", "PENDING"].includes(user.status)) return NextResponse.json({ error: "সদস্য অ্যাক্সেস প্রয়োজন।" }, { status: 403 });

    const payments = await prisma.payment.findMany({
      where: { memberId: user.id },
      orderBy: { submittedAt: "desc" },
    });

    const receivingAccounts: Record<string, { label: string; value: string }[]> = {};
    if (user.status === "ACTIVE") {
      const mobileNumbers = {
        BKASH: process.env.ACS_BKASH_NUMBER,
        NAGAD: process.env.ACS_NAGAD_NUMBER,
        ROCKET: process.env.ACS_ROCKET_NUMBER,
      };
      for (const [method, number] of Object.entries(mobileNumbers)) {
        const value = number?.trim();
        if (value) receivingAccounts[method] = [{ label: "নম্বর", value }];
      }

      const bankName = process.env.ACS_BANK_NAME?.trim();
      const accountName = process.env.ACS_BANK_ACCOUNT_NAME?.trim();
      const accountNumber = process.env.ACS_BANK_ACCOUNT_NUMBER?.trim();
      if (bankName && accountName && accountNumber) {
        receivingAccounts.BANK_TRANSFER = [
          { label: "ব্যাংকের নাম", value: bankName },
          { label: "অ্যাকাউন্টের নাম", value: accountName },
          { label: "অ্যাকাউন্ট নম্বর", value: accountNumber },
        ];
        const branch = process.env.ACS_BANK_BRANCH?.trim();
        const routingNumber = process.env.ACS_BANK_ROUTING_NUMBER?.trim();
        if (branch) receivingAccounts.BANK_TRANSFER.push({ label: "শাখা", value: branch });
        if (routingNumber) receivingAccounts.BANK_TRANSFER.push({ label: "রাউটিং নম্বর", value: routingNumber });
      }
    }

    return NextResponse.json(
      { success: true, payments, receivingAccounts },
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
  const { installmentMonth, amount, paymentMethod, transactionId, senderAccount } = body;
  const month = typeof installmentMonth === "string" ? installmentMonth.trim() : "";
  const method = typeof paymentMethod === "string" ? paymentMethod.trim() : "";
  const reference = typeof transactionId === "string" ? transactionId.trim() : "";
  const sender = typeof senderAccount === "string" ? senderAccount.trim() : "";
  const value = typeof amount === "number" ? amount : Number(amount);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !["BKASH", "NAGAD", "ROCKET", "BANK_TRANSFER"].includes(method)
    || !Number.isFinite(value) || value <= 0 || value > 10000000 || reference.length < 4 || reference.length > 100 || sender.length > 100) {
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
        amount: value,
        paymentMethod: method,
        transactionId: reference,
        senderAccount: sender || null,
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
