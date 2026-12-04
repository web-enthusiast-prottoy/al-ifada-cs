import { NextResponse } from "next/server";
import { allowsWebOrigin, clearSessionCookie, hashPassword, hashToken, isActionCode, isValidNewPassword } from "@/lib/auth";
import { authThrottle } from "@/lib/auth-throttle";
import { prisma } from "@/lib/prisma";

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    if (!allowsWebOrigin(request)) return error("এই অনুরোধটি অনুমোদিত নয়।", 403);
    const body = await request.json().catch(() => null);
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    if (!isActionCode(code) || !isValidNewPassword(body?.password)) {
      return error("অফিসের কোড ও কমপক্ষে ৮ অক্ষরের নতুন পাসওয়ার্ড লিখুন।", 400);
    }

    const tokenHash = hashToken(code);
    const limited = await authThrottle("reset", request, tokenHash);
    if (limited) return limited;
    const reset = await prisma.authActionToken.findFirst({
      where: { tokenHash, purpose: "PASSWORD_RESET", expiresAt: { gt: new Date() },
        user: { role: "MEMBER", status: { in: ["PENDING", "ACTIVE"] } } },
      select: { userId: true, user: { select: { sessionVersion: true } } },
    });
    if (!reset) return error("কোডটি ভুল বা মেয়াদ শেষ হয়েছে। অফিসে যোগাযোগ করুন।", 400);

    const passwordHash = await hashPassword(body.password);
    const completed = await prisma.$transaction(async (tx) => {
      const userId = reset.userId;
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const consumed = await tx.authActionToken.deleteMany({ where: { tokenHash, expiresAt: { gt: new Date() } } });
      if (!consumed.count) return false;
      const changed = await tx.user.updateMany({
        where: { id: userId, role: "MEMBER", status: { in: ["ACTIVE", "PENDING"] }, sessionVersion: reset.user.sessionVersion },
        data: { passwordHash, sessionVersion: { increment: 1 } },
      });
      if (!changed.count) return false;
      await tx.authSession.deleteMany({ where: { userId } });
      await tx.authActionToken.deleteMany({ where: { userId, purpose: "PASSWORD_RESET" } });
      await tx.auditEvent.create({ data: { actorId: userId, action: "PASSWORD_RESET", targetType: "USER", targetId: userId } });
      return true;
    });
    if (!completed) return error("কোডটি আর ব্যবহার করা যাবে না। অফিসে যোগাযোগ করুন।", 409);

    const response = NextResponse.json({ success: true });
    clearSessionCookie(response);
    return response;
  } catch {
    console.error("Member password reset failed");
    return error("পাসওয়ার্ড পরিবর্তন করা যায়নি। একটু পর চেষ্টা করুন।", 500);
  }
}
