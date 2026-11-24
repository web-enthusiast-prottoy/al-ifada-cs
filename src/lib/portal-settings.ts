import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

const settingsId = 1;
const defaultReasons = "চিকিৎসার খরচ|শিক্ষার খরচ|পারিবারিক জরুরি খরচ|অন্যান্য";
const defaultDocuments = "সদস্য আইডি বা পাসবই|আবেদনকারী ও জামিনদারের জাতীয় পরিচয়পত্র|ঋণের কারণের কাগজ, থাকলে";

export async function getPortalSettings() {
  const settings = await prisma.portalSettings.findUnique({ where: { id: settingsId } });
  if (settings) return settings;
  return prisma.portalSettings.upsert({
    where: { id: settingsId },
    update: {},
    create: {
      id: settingsId,
      bkashNumber: process.env.ACS_BKASH_NUMBER?.trim() ?? "",
      nagadNumber: process.env.ACS_NAGAD_NUMBER?.trim() ?? "",
      rocketNumber: process.env.ACS_ROCKET_NUMBER?.trim() ?? "",
      bankName: process.env.ACS_BANK_NAME?.trim() ?? "",
      bankAccountName: process.env.ACS_BANK_ACCOUNT_NAME?.trim() ?? "",
      bankAccountNumber: process.env.ACS_BANK_ACCOUNT_NUMBER?.trim() ?? "",
      bankBranch: process.env.ACS_BANK_BRANCH?.trim() ?? "",
      bankRoutingNumber: process.env.ACS_BANK_ROUTING_NUMBER?.trim() ?? "",
      installmentStartDay: 1,
      installmentEndDay: 10,
      qardOpen: process.env.ACS_QARD_APPLICATIONS_OPEN === "true",
      qardRepaymentMonths: process.env.ACS_QARD_REPAYMENT_MONTHS ?? "1,6,12",
      qardReasons: process.env.ACS_QARD_REASONS ?? defaultReasons,
      qardOfficeDocuments: process.env.ACS_QARD_OFFICE_DOCUMENTS ?? defaultDocuments,
    },
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return prisma.portalSettings.findUniqueOrThrow({ where: { id: settingsId } });
    }
    throw error;
  });
}
