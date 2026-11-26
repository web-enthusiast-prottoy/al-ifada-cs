import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const selection = {
  id: true,
  amountPoisha: true,
  status: true,
  reviewNote: true,
  submittedAt: true,
} satisfies Prisma.WithdrawalRequestSelect;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return json({ error: "অনুগ্রহ করে লগইন করুন।" }, 401);
    if (user.role !== "MEMBER") return json({ error: "সদস্য অ্যাক্সেস প্রয়োজন।" }, 403);

    const requests = await prisma.withdrawalRequest.findMany({
      where: { memberId: user.id },
      select: selection,
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      take: 25,
    });
    return json({ requests, canSubmit: user.status === "ACTIVE" });
  } catch (error) {
    console.error("Withdrawal request list error:", error);
    return json({ error: "উত্তোলনের আবেদন লোড করা যায়নি।" }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return json({ error: "অনুগ্রহ করে লগইন করুন।" }, 401);
    if (user.role !== "MEMBER" || user.status !== "ACTIVE") {
      return json({ error: "উত্তোলনের আবেদন দিতে সক্রিয় সদস্যপদ প্রয়োজন।" }, 403);
    }

    const input = await request.json().catch(() => null);
    const submissionId = input?.submissionId;
    const amountPoisha = input?.amountPoisha;
    if (typeof submissionId !== "string" || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(submissionId)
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
    return json({ request: saved });
  } catch (error) {
    console.error("Withdrawal request submit error:", error);
    return json({ error: "আবেদন জমা দেওয়া যায়নি। আবার চেষ্টা করুন।" }, 500);
  }
}
