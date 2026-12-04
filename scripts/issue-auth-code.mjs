import { createHash, randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const purposes = { "password-reset": "PASSWORD_RESET", "staff-enrollment": "STAFF_ENROLLMENT" };
const [action, memberId, issuerId, caseReference] = process.argv.slice(2);
if (!Object.hasOwn(purposes, action) || !memberId || !issuerId || !/^[A-Za-z0-9._/-]{1,80}$/.test(caseReference ?? "")) {
  console.error("Usage: node scripts/issue-auth-code.mjs password-reset|staff-enrollment MEMBER_ID ADMIN_MEMBER_ID OFFICE_CASE_REFERENCE");
  process.exitCode = 1;
} else {
  const db = new PrismaClient();
  try {
    const result = await db.$transaction(async (tx) => {
      const issuer = await tx.user.findUnique({ where: { memberId: issuerId }, select: { id: true, role: true, status: true } });
      if (issuer?.role !== "ADMIN" || issuer.status !== "ACTIVE") return null;
      await tx.$queryRaw`SELECT id FROM "User" WHERE "memberId" = ${memberId} FOR UPDATE`;
      const user = await tx.user.findUnique({
        where: { memberId }, select: { id: true, role: true, status: true, totpSecret: true },
      });
      if (!user) return null;
      const eligible = action === "password-reset"
        ? user.role === "MEMBER" && ["ACTIVE", "PENDING"].includes(user.status)
        : ["ADMIN", "MANAGER"].includes(user.role) && user.status === "ACTIVE" && !user.totpSecret;
      if (!eligible) return null;

      const code = randomBytes(32).toString("base64url");
      const now = new Date();
      const expiresAt = new Date(now.getTime() + (action === "password-reset" ? 15 : 30) * 60 * 1000);
      const purpose = purposes[action];
      await tx.authActionToken.deleteMany({ where: { userId: user.id, purpose } });
      await tx.authActionToken.create({
        data: { tokenHash: createHash("sha256").update(code).digest("hex"), userId: user.id, purpose, expiresAt },
      });
      await tx.auditEvent.create({
        data: { actorId: issuer.id, action: purpose + "_ISSUED", targetType: "USER", targetId: user.id, details: { caseReference } },
      });
      return { code, expiresAt };
    });
    if (!result) {
      console.error("The member or issuing administrator is ineligible for this operation.");
      process.exitCode = 1;
    } else {
      console.log("One-time code (expires " + result.expiresAt.toISOString() + "): " + result.code);
    }
  } catch {
    console.error("Could not issue the one-time code.");
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
