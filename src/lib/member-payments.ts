import type { Payment } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPortalSettings } from "@/lib/portal-settings";

export function memberPaymentView(payment: Payment, legacyStatus = false) {
  const reversedForLegacyClient = legacyStatus && payment.status === "REVERSED";
  return {
    id: payment.id,
    memberId: payment.memberId,
    installmentMonth: payment.installmentMonth,
    amount: Number(payment.amount),
    paymentType: payment.paymentType,
    paymentMethod: payment.paymentMethod,
    transactionId: payment.transactionId,
    senderAccount: payment.senderAccount,
    slipImageUrl: payment.slipImageUrl,
    submittedAt: payment.submittedAt,
    status: reversedForLegacyClient ? "REJECTED" : payment.status,
    verifiedById: payment.verifiedById,
    verifiedAt: payment.verifiedAt,
    rejectionReason: reversedForLegacyClient ? payment.reversalReason : payment.rejectionReason,
    reversedAt: payment.reversedAt,
    reversalReason: payment.reversalReason,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

export async function getMemberPayments(user: { id: string; status: string }, legacyStatus = false) {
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

  return {
    success: true,
    payments: payments.map((payment) => memberPaymentView(payment, legacyStatus)),
    receivingAccounts,
    receivingAccountRevision: settings.receivingRevision,
    installmentWindow: {
      startDay: settings.installmentStartDay,
      endDay: settings.installmentEndDay,
    },
  };
}
