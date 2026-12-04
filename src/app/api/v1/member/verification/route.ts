import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  getVerificationReason, getVerificationStatus, verificationLabels, verificationNextSteps, type VerificationResponse,
} from "@/lib/member-verification";
import { prisma } from "@/lib/prisma";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return json({ error: "অনুগ্রহ করে লগইন করুন।" }, 401);
    if (user.role !== "MEMBER") return json({ error: "সদস্য অ্যাকাউন্ট দিয়ে প্রবেশ করুন।" }, 403);

    const member = await prisma.user.findUnique({
      where: { id: user.id },
      select: { role: true, status: true, memberVerification: { select: { id: true, status: true, reasonCode: true } } },
    });
    if (member?.role !== "MEMBER") return json({ error: "সদস্য অ্যাকাউন্ট পাওয়া যায়নি।" }, 403);

    const verification = member.memberVerification;
    const status = getVerificationStatus(verification?.status);
    const supportPhone = (process.env.ACS_SUPPORT_PHONE ?? process.env.EXPO_PUBLIC_SUPPORT_PHONE)?.replace(/[ ()-]/g, "");
    const supportEmail = (process.env.ACS_SUPPORT_EMAIL ?? process.env.EXPO_PUBLIC_SUPPORT_EMAIL)?.trim();
    const pending = member.status === "PENDING";
    const active = member.status === "ACTIVE";

    return json({
      accountStatus: member.status,
      label: pending ? verificationLabels[status]
        : active ? (status === "APPROVED" ? verificationLabels.APPROVED : "সদস্যপদ সক্রিয়") : "সদস্যপদ বর্তমানে সক্রিয় নয়",
      nextStep: pending ? verificationNextSteps[status] : active ? null : "বিস্তারিত জানতে কার্যালয়ে যোগাযোগ করুন।",
      reason: pending ? getVerificationReason(verification?.reasonCode) : null,
      caseReference: verification?.id ?? null,
      support: {
        phone: supportPhone && /^\+?\d{7,15}$/.test(supportPhone) ? supportPhone : null,
        email: supportEmail && /^[\w.!+~-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(supportEmail) ? supportEmail : null,
      },
    } satisfies VerificationResponse);
  } catch (error) {
    console.error("Member verification lookup failed", error);
    return json({ error: "পরিচয় যাচাইয়ের তথ্য লোড করা যায়নি।" }, 500);
  }
}
