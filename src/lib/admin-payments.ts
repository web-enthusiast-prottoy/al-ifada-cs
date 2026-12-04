import type { Prisma } from "@prisma/client";
import { isPaymentStatus, paymentStatuses, type PaymentStatus } from "@/lib/admin-payment-status";
import { isOwnedPaymentSlip } from "@/lib/payment-reconciliation";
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

export async function getAdminPayments(params: URLSearchParams) {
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
        { transactionId: { contains: term, mode: "insensitive" } },
        { reconciledReference: { contains: term, mode: "insensitive" } },
        { senderAccount: { contains: term } },
        { member: { fullName: { contains: term } } },
        { member: { memberId: { contains: term } } },
        { member: { phone: { contains: term } } },
      ] })),
    }),
  };

  const [{ payments, count, page, pageCount }, months] = await Promise.all([
    prisma.$transaction(async (tx) => {
      const count = await tx.payment.count({ where });
      const pageCount = Math.max(1, Math.ceil(count / pageSize));
      const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(pageCount, requestedPage)) : 1;
      const payments = await tx.payment.findMany({
        where, skip: (page - 1) * pageSize, take: pageSize,
        orderBy: [Object.hasOwn(orders, sort) ? orders[sort] : orders.oldest, { id: "asc" }],
        select: {
          id: true, memberId: true, status: true, verifiedAt: true, rejectionReason: true,
          receivingAccountScope: true, reconciledReference: true, statementDate: true,
          slipImageUrl: true, reversedAt: true, reversalReason: true,
          amount: true, installmentMonth: true, paymentMethod: true, transactionId: true, senderAccount: true, submittedAt: true,
          member: { select: { memberId: true, fullName: true, phone: true } },
        },
      });
      return { payments, count, page, pageCount };
    }),
    preview ? [] : prisma.payment.groupBy({
      by: ["installmentMonth"], orderBy: { installmentMonth: "desc" },
    }),
  ]);

  return {
    payments: payments.map(({ memberId, slipImageUrl, ...payment }) => ({
      ...payment,
      amount: Number(payment.amount),
      hasSlip: !!slipImageUrl && isOwnedPaymentSlip(slipImageUrl, memberId),
      status: payment.status as PaymentStatus,
      submittedAt: payment.submittedAt.toISOString(),
      verifiedAt: payment.verifiedAt?.toISOString() ?? null,
      reversedAt: payment.reversedAt?.toISOString() ?? null,
    })),
    count,
    page,
    pageCount,
    months: months.map(({ installmentMonth }) => installmentMonth),
  };
}
