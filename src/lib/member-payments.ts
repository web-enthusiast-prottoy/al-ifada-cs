import { prisma } from "@/lib/prisma";
import { getPortalSettings } from "@/lib/portal-settings";

export async function getMemberPayments(user: { id: string; status: string }) {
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

  return { success: true, payments, receivingAccounts, installmentWindow: {
    startDay: settings.installmentStartDay,
    endDay: settings.installmentEndDay,
  } };
}
