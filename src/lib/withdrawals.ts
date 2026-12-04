import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { isDatabaseError, runLedgerTransaction } from "@/lib/ledger-transaction";
import { prisma } from "@/lib/prisma";

type WithdrawalDecision =
  | { kind: "APPROVE"; note: string }
  | { kind: "REJECT"; note: string }
  | { kind: "SETTLE"; payoutReference: string };

type WithdrawalError = { status: number; error: string };
export const withdrawalIdPattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export function withdrawalReceiptId(id: string) {
  return `ACS-WD-${id.toUpperCase()}`;
}

export function parseWithdrawalDecision(input: {
  decision?: unknown; note?: unknown; payoutReference?: unknown; payoutConfirmed?: unknown;
}): WithdrawalDecision | WithdrawalError {
  const kind = input.decision;
  if (kind === "SETTLE") {
    const reference = input.payoutReference;
    const payoutReference = typeof reference === "string" && reference.length <= 100
      ? reference.normalize("NFKC").trim().toUpperCase()
        .replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6))
      : "";
    return /^[A-Z0-9][A-Z0-9._/-]{2,99}$/.test(payoutReference) && input.payoutConfirmed === true
      ? { kind, payoutReference }
      : { status: 400, error: "টাকা পাঠানোর বিষয়টি নিশ্চিত করে সঠিক লেনদেন নম্বর দিন।" };
  }
  if (kind !== "APPROVE" && kind !== "REJECT") return { status: 400, error: "আবেদন ও সিদ্ধান্ত নির্বাচন করুন।" };
  const note = typeof input.note === "string" ? input.note.trim() : "";
  if (note.length > 500 || note.includes("\0") || (kind === "REJECT" && !note)) {
    return { status: 400, error: "সদস্যকে জানানোর জন্য ৫০০ অক্ষরের মধ্যে কারণ লিখুন।" };
  }
  return { kind, note };
}

export async function decideWithdrawal(id: string, adminId: string, decision: WithdrawalDecision): Promise<WithdrawalError | null> {
  try {
    return await runLedgerTransaction(async (tx) => {
      const withdrawal = await tx.withdrawalRequest.findUnique({
        where: { id },
        include: { member: { select: { fullName: true, memberId: true, passbookNumber: true, fundType: true, status: true } } },
      });
      if (!withdrawal) return { status: 404, error: "উত্তোলনের আবেদন পাওয়া যায়নি।" };

      const { memberId, status, amountPoisha, member } = withdrawal;
      const now = new Date();
      const reviewable = status === "PENDING" || status === "REVIEWED";
      const amount = new Prisma.Decimal(amountPoisha).div(100);
      let nextStatus: string;
      let update: Prisma.WithdrawalRequestUpdateInput;
      let note: string | null = null;
      let payoutReference: string | null = null;

      if (decision.kind === "REJECT") {
        if (status === "REJECTED") return null;
        if (!reviewable && status !== "APPROVED") return { status: 409, error: "এই আবেদনটি এখন বাতিল করা যাবে না।" };
        note = decision.note;
        nextStatus = "REJECTED";
        update = { status: nextStatus, reviewNote: note, reviewedAt: now };
      } else {
        if (decision.kind === "APPROVE") {
          if (status === "APPROVED") return null;
          if (!reviewable || member.status !== "ACTIVE") {
            return { status: 409, error: "সক্রিয় সদস্যের অপেক্ষমাণ আবেদনই অনুমোদন করা যাবে।" };
          }
        } else {
          if (status === "SETTLED") {
            return withdrawal.payoutReference === decision.payoutReference
              ? null : { status: 409, error: "এই উত্তোলনের টাকা পাঠানো আগেই নথিভুক্ত হয়েছে।" };
          }
          if (status !== "APPROVED") return { status: 409, error: "টাকা পাঠানো নথিভুক্ত করার আগে আবেদন অনুমোদন করুন।" };
        }
        if (!amount.gt(0)) return { status: 409, error: "আবেদনের পরিমাণ ঠিক নেই।" };

        const [latestEntry, reserved] = await Promise.all([
          tx.passbookEntry.findFirst({
            where: { memberId },
            orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
            select: { runningBalance: true, entryDate: true },
          }),
          tx.withdrawalRequest.aggregate({ where: { memberId, status: "APPROVED" }, _sum: { amountPoisha: true } }),
        ]);
        const balance = new Prisma.Decimal(latestEntry?.runningBalance ?? 0);
        const held = new Prisma.Decimal(reserved._sum.amountPoisha ?? 0).div(100);

        if (decision.kind === "APPROVE") {
          if (balance.minus(held).lessThan(amount)) return { status: 409, error: "অনুমোদনের জন্য সদস্যের উত্তোলনযোগ্য ব্যালেন্স যথেষ্ট নয়।" };
          note = decision.note || withdrawal.reviewNote;
          nextStatus = "APPROVED";
          update = { status: nextStatus, reviewNote: note, reviewedAt: now };
        } else {
          if (balance.lessThan(held) || balance.lessThan(amount)) {
            return { status: 409, error: "পাসবইয়ের ব্যালেন্স ও অনুমোদিত উত্তোলনের হিসাব মিলিয়ে নিন।" };
          }
          payoutReference = decision.payoutReference;
          nextStatus = "SETTLED";
          const runningBalance = balance.minus(amount);
          const signatureHash = createHash("sha256").update(JSON.stringify([
            withdrawalReceiptId(id), memberId, adminId, now.toISOString(), payoutReference, amountPoisha, runningBalance.toFixed(2),
          ])).digest("hex");
          const entryDate = new Date(Math.max(now.getTime(), (latestEntry?.entryDate.getTime() ?? 0) + 1));
          await tx.passbookEntry.create({
            data: {
              memberId, withdrawalRequestId: id, fundType: member.fundType, entryDate,
              particulars: `উত্তোলন · ${payoutReference}`, withdrawalAmount: amount, runningBalance, signatureHash,
            },
          });
          update = {
            status: nextStatus, settledAt: now, payoutReference, receiptMemberName: member.fullName,
            receiptMemberCode: member.memberId, receiptPassbookNumber: member.passbookNumber,
          };
        }
      }

      await tx.withdrawalRequest.update({ where: { id }, data: update });
      await tx.auditEvent.create({ data: {
        actorId: adminId, action: `WITHDRAWAL_${nextStatus}`, targetType: "WITHDRAWAL", targetId: id,
        details: { action: decision.kind, priorStatus: status, amountPoisha, note, payoutReference },
      } });
      return null;
    });
  } catch (error) {
    if (isDatabaseError(error, "P2002") && decision.kind === "SETTLE") {
      const saved = await prisma.withdrawalRequest.findUnique({ where: { id }, select: { status: true, payoutReference: true } });
      if (saved?.status === "SETTLED" && saved.payoutReference === decision.payoutReference) return null;
      return { status: 409, error: "এই লেনদেন নম্বরটি ইতোমধ্যে নথিভুক্ত হয়েছে।" };
    }
    if (isDatabaseError(error, "P1008", "P2028", "P2034")) {
      return { status: 409, error: "হিসাবটি পরিবর্তিত হয়েছে। পাতা হালনাগাদ করে আবার চেষ্টা করুন।" };
    }
    throw error;
  }
}
