import { NextResponse } from "next/server";
import { allowsWebOrigin, getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { changedReceivingFields, readReceivingAccounts } from "@/lib/receiving-accounts";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!allowsWebOrigin(request)) return NextResponse.json({ error: "এই অনুরোধটি অনুমোদিত নয়।" }, { status: 403 });
    const admin = await getAuthenticatedUser(request);
    if (admin?.role !== "ADMIN") return NextResponse.json({ error: "অ্যাক্সেস অনুমোদিত নয়।" }, { status: 403 });
    const { id } = await params;
    const body = await request.json().catch(() => null);
    if (body?.decision !== "APPROVED" && body?.decision !== "REJECTED") {
      return NextResponse.json({ error: "একটি সিদ্ধান্ত বেছে নিন।" }, { status: 400 });
    }
    const decision: "APPROVED" | "REJECTED" = body.decision;

    const result = await prisma.$transaction(async (tx) => {
      const proposal = await tx.receivingAccountChange.findUnique({ where: { id } });
      if (!proposal || proposal.status !== "PENDING") return "closed";
      if (admin.id === proposal.requestedById) return "maker";

      await tx.$queryRaw`SELECT id FROM "PortalSettings" WHERE id = 1 FOR UPDATE`;
      const current = await tx.portalSettings.findUniqueOrThrow({ where: { id: 1 } });
      const accounts = readReceivingAccounts(proposal.proposedAccounts);
      if (!accounts || (decision === "APPROVED" && current.receivingRevision !== proposal.expectedRevision)) return "closed";

      const claim = await tx.receivingAccountChange.updateMany({
        where: { id, status: "PENDING" },
        data: { status: decision, reviewedAt: new Date(), reviewedById: admin.id },
      });
      if (!claim.count) return "closed";
      if (decision === "APPROVED") {
        await tx.portalSettings.update({
          where: { id: 1 },
          data: { ...accounts, revision: { increment: 1 }, receivingRevision: { increment: 1 } },
        });
      }
      await tx.auditEvent.create({
        data: { actorId: admin.id, action: "RECEIVING_ACCOUNTS_" + decision, targetType: "RECEIVING_ACCOUNT_CHANGE",
          targetId: id, details: { fields: changedReceivingFields(current, accounts) } },
      });
      return "decided";
    });
    if (result === "maker") return NextResponse.json({ error: "অনুরোধের সিদ্ধান্ত অন্য একজন অ্যাডমিনকে দিতে হবে।" }, { status: 403 });
    if (result !== "decided") return NextResponse.json({ error: "এই আবেদনটির সিদ্ধান্ত দেওয়া যাচ্ছে না। পাতা রিফ্রেশ করুন।" }, { status: 409 });
    return NextResponse.json({ success: true });
  } catch {
    console.error("Receiving account decision failed");
    return NextResponse.json({ error: "সিদ্ধান্ত সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
}
