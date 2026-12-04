import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { allowsWebOrigin, getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { WithdrawalItem, WithdrawalsPage } from "@/lib/withdrawal-display";
import { withdrawalIdPattern, withdrawalReceiptId } from "@/lib/withdrawals";

const pageSize = 25;
const selection = {
  id: true, amountPoisha: true, status: true, reviewNote: true, submittedAt: true, settledAt: true,
  payoutReference: true, receiptMemberName: true, receiptMemberCode: true, receiptPassbookNumber: true,
} satisfies Prisma.WithdrawalRequestSelect;

function serialize(request: Prisma.WithdrawalRequestGetPayload<{ select: typeof selection }>): WithdrawalItem {
  const { id, amountPoisha, status, reviewNote, submittedAt, settledAt, payoutReference, receiptMemberName,
    receiptMemberCode, receiptPassbookNumber } = request;
  const receipt = status === "SETTLED" && settledAt && payoutReference && receiptMemberName && receiptMemberCode ? {
    receiptId: withdrawalReceiptId(id), payoutReference, settledAt: settledAt.toISOString(), memberName: receiptMemberName,
    memberCode: receiptMemberCode, passbookNumber: receiptPassbookNumber,
  } : null;
  return { id, amountPoisha, status, reviewNote, submittedAt: submittedAt.toISOString(), receipt };
}

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return json({ error: "অনুগ্রহ করে লগইন করুন।" }, 401);
    if (user.role !== "MEMBER") return json({ error: "সদস্য অ্যাক্সেস প্রয়োজন।" }, 403);

    const before = new URL(request.url).searchParams.get("before");
    let cursor: { id: string; submittedAt: Date } | null = null;
    if (before !== null) {
      if (!withdrawalIdPattern.test(before)) return json({ error: "আবেদনের পাতা পাওয়া যায়নি।" }, 400);
      cursor = await prisma.withdrawalRequest.findFirst({ where: { id: before, memberId: user.id },
        select: { id: true, submittedAt: true } });
      if (!cursor) return json({ error: "আবেদনের পাতা পাওয়া যায়নি।" }, 404);
    }
    const requests = await prisma.withdrawalRequest.findMany({
      where: {
        memberId: user.id,
        OR: cursor ? [{ submittedAt: { lt: cursor.submittedAt } }, { submittedAt: cursor.submittedAt, id: { lt: cursor.id } }] : undefined,
      },
      select: selection,
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      take: pageSize + 1,
    });
    const page: WithdrawalsPage = {
      requests: requests.slice(0, pageSize).map(serialize),
      canSubmit: user.status === "ACTIVE",
      nextCursor: requests.length > pageSize ? requests[pageSize - 1].id : null,
    };
    return json(page);
  } catch (error) {
    console.error("Withdrawal request list error:", error);
    return json({ error: "উত্তোলনের আবেদন লোড করা যায়নি।" }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return json({ error: "অনুগ্রহ করে লগইন করুন।" }, 401);
    if (user.role !== "MEMBER" || user.status !== "ACTIVE" || !allowsWebOrigin(request)) {
      return json({ error: "উত্তোলনের আবেদন দিতে সক্রিয় সদস্যপদ প্রয়োজন।" }, 403);
    }

    const input = await request.json().catch(() => null);
    const submissionId = input?.submissionId;
    const amountPoisha = input?.amountPoisha;
    if (typeof submissionId !== "string" || !withdrawalIdPattern.test(submissionId)
      || typeof amountPoisha !== "number" || !Number.isInteger(amountPoisha) || amountPoisha < 1 || amountPoisha > 2_147_483_647) {
      return json({ error: "উত্তোলনের সঠিক পরিমাণ লিখুন।" }, 400);
    }

    await prisma.withdrawalRequest.createMany({
      data: { memberId: user.id, submissionId, amountPoisha },
      skipDuplicates: true,
    });
    const saved = await prisma.withdrawalRequest.findUniqueOrThrow({
      where: { memberId_submissionId: { memberId: user.id, submissionId } },
      select: selection,
    });
    if (saved.amountPoisha !== amountPoisha) {
      return json({ error: "এই আবেদনটি আগে জমা হয়েছে। তালিকা দেখুন।" }, 409);
    }
    return json({ request: serialize(saved) });
  } catch (error) {
    console.error("Withdrawal request submit error:", error);
    return json({ error: "আবেদন জমা দেওয়া যায়নি। আবার চেষ্টা করুন।" }, 500);
  }
}
