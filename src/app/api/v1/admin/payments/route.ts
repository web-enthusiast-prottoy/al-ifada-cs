import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { isPaymentStatus, paymentStatuses } from "@/lib/admin-payment-status";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const orders: Record<string, Prisma.PaymentOrderByWithRelationInput> = {
  oldest: { submittedAt: "asc" },
  newest: { submittedAt: "desc" },
  highest: { amount: "desc" },
  lowest: { amount: "asc" },
};

function dhakaDay(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00+06:00`);
  return Number.isFinite(date.getTime()) ? date : undefined;
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (user?.status !== "ACTIVE" || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
      return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস।" }, { status: 403 });
    }

    const params = new URL(request.url).searchParams;
    const status = params.get("status");
    const method = params.get("method");
    const month = params.get("month");
    const from = dhakaDay(params.get("from"));
    const to = dhakaDay(params.get("to"));
    const minimum = params.get("minimum");
    const maximum = params.get("maximum");
    const gte = minimum !== null && Number.isFinite(Number(minimum)) ? Number(minimum) : undefined;
    const lte = maximum !== null && Number.isFinite(Number(maximum)) ? Number(maximum) : undefined;
    const search = (params.get("q") ?? "").slice(0, 160).normalize("NFKC").trim()
      .replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
    const sort = params.get("sort") ?? "oldest";
    const requestedPage = Number(params.get("page"));
    const preview = params.get("preview") === "1";
    const pageSize = preview ? 4 : 25;

    const where: Prisma.PaymentWhereInput = {
      status: preview ? "PENDING" : isPaymentStatus(status) ? status : { in: Object.keys(paymentStatuses) },
      ...(method && { paymentMethod: method }),
      ...(month && { installmentMonth: month }),
      ...(from || to ? { submittedAt: { gte: from, lt: to && new Date(to.getTime() + 86_400_000) } } : {}),
      ...(gte !== undefined || lte !== undefined ? { amount: { gte, lte } } : {}),
      ...(search && {
        AND: search.split(/\s+/u).map((term) => ({ OR: [
          { transactionId: { contains: term } },
          { senderAccount: { contains: term } },
          { member: { fullName: { contains: term } } },
          { member: { memberId: { contains: term } } },
          { member: { phone: { contains: term } } },
        ] })),
      }),
    };

    const { payments, count, page, pageCount, months } = await prisma.$transaction(async (tx) => {
      const count = await tx.payment.count({ where });
      const pageCount = Math.max(1, Math.ceil(count / pageSize));
      const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(pageCount, requestedPage)) : 1;
      const payments = await tx.payment.findMany({
        where, skip: (page - 1) * pageSize, take: pageSize,
        orderBy: [Object.hasOwn(orders, sort) ? orders[sort] : orders.oldest, { id: "asc" }],
        select: {
          id: true, status: true, verifiedAt: true, rejectionReason: true,
          amount: true, installmentMonth: true, paymentMethod: true, transactionId: true, senderAccount: true, submittedAt: true,
          member: { select: { memberId: true, fullName: true, phone: true } },
        },
      });
      const months = preview ? [] : await tx.payment.groupBy({
        by: ["installmentMonth"], orderBy: { installmentMonth: "desc" },
      });
      return { payments, count, page, pageCount, months };
    });

    return NextResponse.json({
      payments, count, page, pageCount, months: months.map(({ installmentMonth }) => installmentMonth),
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Admin payments list error:", error);
    return NextResponse.json({ error: "কিস্তির তালিকা লোড করা যায়নি।" }, { status: 500 });
  }
}
