import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getVerificationReason } from "@/lib/member-verification";
import { prisma } from "@/lib/prisma";

type Decision = "IN_REVIEW" | "CHANGES_REQUIRED" | "REJECTED" | "APPROVED";

function isDecision(value: unknown): value is Decision {
  return value === "IN_REVIEW" || value === "CHANGES_REQUIRED" || value === "REJECTED" || value === "APPROVED";
}

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

const conflict = "আবেদনটি পরিবর্তন হয়েছে। পাতা হালনাগাদ করে আবার দেখুন।";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (admin?.role !== "ADMIN" || admin.status !== "ACTIVE") {
      return json({ error: "শুধু সক্রিয় অ্যাডমিন পরিচয় যাচাই করতে পারবেন।" }, 403);
    }

    const { id } = await params;
    if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
      return json({ error: "সিদ্ধান্তের তথ্য JSON হিসেবে পাঠান।" }, 415);
    }
    const input = await request.json().catch(() => null);
    const status = input?.status;
    const expectedRevision = input?.expectedRevision;
    const expectedMemberRevision = input?.expectedMemberRevision;
    const reasonCode = typeof input?.reasonCode === "string" ? input.reasonCode : null;
    const requiresReason = status === "CHANGES_REQUIRED" || status === "REJECTED";
    if (!isDecision(status) || (expectedRevision !== null && typeof expectedRevision !== "string")
      || typeof expectedMemberRevision !== "string" || (requiresReason && !getVerificationReason(reasonCode))
      || (status === "APPROVED" && input?.confirmed !== true)) {
      return json({ error: "সিদ্ধান্ত, কারণ বা পরিচয় যাচাইয়ের নিশ্চিতকরণ ঠিক করে দিন।" }, 400);
    }
    if (status === "APPROVED" && process.env.ACS_ASSISTED_VERIFICATION_ENABLED !== "true") {
      return json({ error: "কার্যালয়ের অনুমোদিত পরিচয় যাচাই প্রক্রিয়া চালু হলে সদস্যপদ সক্রিয় করা যাবে।" }, 503);
    }

    const result = await prisma.$transaction(async (tx) => {
      const [reviewer, member] = await Promise.all([
        tx.user.findUnique({ where: { id: admin.id }, select: { role: true, status: true } }),
        tx.user.findUnique({
          where: { id },
          select: { role: true, status: true, updatedAt: true, memberVerification: true },
        }),
      ]);
      if (reviewer?.role !== "ADMIN" || reviewer.status !== "ACTIVE") return { code: 403 } as const;
      if (member?.role !== "MEMBER") return { code: 404 } as const;

      const current = member.memberVerification;
      if (member.status !== "PENDING"
        || member.updatedAt.toISOString() !== expectedMemberRevision
        || (current?.updatedAt.toISOString() ?? null) !== expectedRevision
        || (status === "IN_REVIEW" ? current?.status === "IN_REVIEW" : current?.status !== "IN_REVIEW")) {
        return { code: 409 } as const;
      }

      const data = { status, reasonCode: requiresReason ? reasonCode : null, reviewedById: admin.id };
      const verification = current
        ? await tx.memberVerification.update({ where: { id: current.id }, data })
        : await tx.memberVerification.create({ data: { ...data, memberId: id } });

      if (status === "APPROVED") await tx.user.update({ where: { id }, data: { status: "ACTIVE" } });
      await tx.auditEvent.create({
        data: {
          actorId: admin.id,
          action: status === "APPROVED" ? "MEMBER_ACTIVATED" : "MEMBER_VERIFICATION_UPDATED",
          targetType: "MEMBER_VERIFICATION",
          targetId: verification.id,
          details: { memberId: id, from: current?.status ?? "AWAITING_CONTACT", to: status, reasonCode: data.reasonCode },
        },
      });
      return { code: 200, caseReference: verification.id } as const;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (result.code === 403) return json({ error: "আপনার পরিচয় যাচাইয়ের অনুমতি নেই।" }, 403);
    if (result.code === 404) return json({ error: "সদস্য পাওয়া যায়নি।" }, 404);
    if (result.code === 409) return json({ error: conflict }, 409);
    return json({ caseReference: result.caseReference });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code)) {
      return json({ error: conflict }, 409);
    }
    console.error("Member verification decision failed", error);
    return json({ error: "যাচাইয়ের সিদ্ধান্ত সংরক্ষণ করা যায়নি।" }, 500);
  }
}
