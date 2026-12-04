import { getPortalSettings } from "@/lib/portal-settings";
import { prisma } from "@/lib/prisma";
import { qardOptions } from "@/lib/qard";

export const qardApplicationSummary = { id: true, amountPoisha: true, submittedAt: true, status: true, decidedAt: true, decisionReason: true } as const;

export async function getMemberQard(memberId: string) {
  const [settings, latestApplication] = await Promise.all([
    getPortalSettings(),
    prisma.qardApplication.findFirst({
      where: { applicantId: memberId },
      orderBy: { submittedAt: "desc" },
      select: qardApplicationSummary,
    }),
  ]);
  return { options: qardOptions(settings), latestApplication };
}
