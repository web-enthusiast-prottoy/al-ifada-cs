import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMemberQard, qardApplicationSummary } from "@/lib/member-qard";
import { getPortalSettings } from "@/lib/portal-settings";
import { qardEligibility, qardOptions } from "@/lib/qard";

const privateHeaders = { "Cache-Control": "private, no-store" };
const submissionPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: privateHeaders });
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return failure("অনুগ্রহ করে লগইন করুন।", 401);
    if (user.role !== "MEMBER" || user.status !== "ACTIVE" || user.fundType !== "SAVINGS") {
      return failure("এই আবেদন সক্রিয় সেভিংস ফান্ড সদস্যদের জন্য।", 403);
    }

    return NextResponse.json(await getMemberQard(user.id), { headers: privateHeaders });
  } catch {
    return failure("আবেদনের তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।", 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return failure("অনুগ্রহ করে লগইন করুন।", 401);
    if (user.role !== "MEMBER" || user.status !== "ACTIVE" || user.fundType !== "SAVINGS") {
      return failure("এই আবেদন সক্রিয় সেভিংস ফান্ড সদস্যদের জন্য।", 403);
    }
    const options = qardOptions(await getPortalSettings());
    if (!options.open) return failure("এখন ঋণের আবেদন নেওয়া হচ্ছে না।", 409);

    const payload: unknown = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object") return failure("আবেদনের তথ্য ঠিক করে দিন।", 400);
    const { submissionId, amountPoisha, repaymentMonths, reason, note, guarantorName, guarantorPhone } =
      payload as Record<string, unknown>;
    if (
      typeof submissionId !== "string" || !submissionPattern.test(submissionId)
      || typeof amountPoisha !== "number" || !Number.isInteger(amountPoisha) || amountPoisha <= 0 || amountPoisha > 2_147_483_647
      || typeof repaymentMonths !== "number" || !options.repaymentMonths.includes(repaymentMonths)
      || typeof reason !== "string" || !options.reasons.includes(reason)
      || typeof note !== "string" || !note.trim() || note.trim().length > 500
      || typeof guarantorName !== "string" || !guarantorName.trim() || guarantorName.trim().length > 100
      || typeof guarantorPhone !== "string" || !/^01[3-9][0-9]{8}$/.test(guarantorPhone)
    ) {
      return failure("পরিমাণ, ঋণের কারণ, ফেরতের সময় ও জামিনদারের তথ্য ঠিক করে দিন।", 400);
    }

    const unique = { applicantId_submissionId: { applicantId: user.id, submissionId } };
    const previous = await prisma.qardApplication.findUnique({ where: unique, select: qardApplicationSummary });
    if (previous) return NextResponse.json({ application: previous }, { headers: privateHeaders });

    try {
      const application = await prisma.$transaction(async (tx) => {
        const [member, latestEntry, approvedWithdrawals] = await Promise.all([
          tx.user.findUnique({ where: { id: user.id }, select: { status: true, role: true, fundType: true, joinedDate: true } }),
          tx.passbookEntry.findFirst({
            where: { memberId: user.id },
            orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
            select: { runningBalance: true },
          }),
          tx.withdrawalRequest.aggregate({ where: { memberId: user.id, status: "APPROVED" }, _sum: { amountPoisha: true } }),
        ]);
        if (!member || member.role !== "MEMBER") return null;
        const available = Number(latestEntry?.runningBalance ?? 0) - (approvedWithdrawals._sum.amountPoisha ?? 0) / 100;
        const eligibility = qardEligibility(member, Math.max(0, available));
        if (!eligibility.isEligible || amountPoisha > eligibility.limitPoisha) return null;

        return tx.qardApplication.create({
          data: {
            applicantId: user.id, submissionId, amountPoisha, repaymentMonths, reason,
            note: note.trim(), guarantorName: guarantorName.trim(), guarantorPhone,
          },
          select: qardApplicationSummary,
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      if (!application) return failure("সদস্যতার মেয়াদ বা বর্তমান ঋণসীমা অনুযায়ী এই আবেদন করা যাবে না।", 422);
      return NextResponse.json({ application }, { status: 201, headers: privateHeaders });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code)) {
        const existing = await prisma.qardApplication.findUnique({ where: unique, select: qardApplicationSummary });
        if (existing) return NextResponse.json({ application: existing }, { headers: privateHeaders });
      }
      throw error;
    }
  } catch {
    return failure("আবেদন পাঠানো যায়নি। আবার চেষ্টা করুন।", 500);
  }
}
