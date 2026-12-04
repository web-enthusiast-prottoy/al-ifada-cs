import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { hashToken, isActionCode } from "./auth";
import { prisma } from "./prisma";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function mfaKey() {
  const key = process.env.ACS_TOTP_KEY;
  if (!key || !/^[a-f0-9]{64}$/i.test(key)) throw new Error("ACS_TOTP_KEY must contain 64 hexadecimal characters");
  return Buffer.from(key, "hex");
}

function encodeBase32(bytes: Buffer) {
  let accumulator = 0;
  let bits = 0;
  let text = "";
  for (const byte of bytes) {
    accumulator = (accumulator << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      text += alphabet[(accumulator >>> bits) & 31];
    }
  }
  if (bits) text += alphabet[(accumulator << (5 - bits)) & 31];
  return text;
}

function decodeBase32(text: string) {
  let accumulator = 0;
  let bits = 0;
  const bytes: number[] = [];
  for (const letter of text) {
    const value = alphabet.indexOf(letter);
    if (value < 0) throw new Error("Invalid authenticator secret");
    accumulator = (accumulator << 5) | value;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((accumulator >>> bits) & 255);
    }
  }
  return Buffer.from(bytes);
}

export function totpAt(secret: string, counter: bigint) {
  const input = Buffer.alloc(8);
  input.writeBigUInt64BE(counter);
  const hash = createHmac("sha1", decodeBase32(secret)).update(input).digest();
  const offset = hash[hash.length - 1] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, "0");
}

function verifyCounter(secret: string, otp: string, lastCounter: bigint | null) {
  if (!/^\d{6}$/.test(otp)) return null;
  const current = BigInt(Math.floor(Date.now() / 30000));
  for (const counter of [current, current - 1n, current + 1n]) {
    if (counter < 0n || (lastCounter !== null && counter <= lastCounter)) continue;
    if (timingSafeEqual(Buffer.from(totpAt(secret, counter)), Buffer.from(otp))) return counter;
  }
  return null;
}

function encryptSecret(secret: string, userId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", mfaKey(), iv);
  cipher.setAAD(Buffer.from(userId));
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((part) => part.toString("base64url")).join(".");
}

function decryptSecret(encrypted: string, userId: string) {
  const [iv, tag, data] = encrypted.split(".").map((part) => Buffer.from(part, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", mfaKey(), iv);
  decipher.setAAD(Buffer.from(userId));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

type StaffAccount = {
  id: string; role: string; passwordHash: string; sessionVersion: number;
  totpSecret: string | null; totpLastCounter: bigint | null;
};

export async function verifyStaffMfa(user: StaffAccount, otp: string, enrollmentCode: string) {
  const identity = { id: user.id, role: user.role, status: "ACTIVE", sessionVersion: user.sessionVersion, passwordHash: user.passwordHash };
  if (user.totpSecret) {
    if (!otp) return { code: "MFA_REQUIRED" } as const;
    const counter = verifyCounter(decryptSecret(user.totpSecret, user.id), otp, user.totpLastCounter);
    if (counter === null) return { code: "MFA_INVALID" } as const;
    const accepted = await prisma.user.updateMany({
      where: { ...identity, totpSecret: user.totpSecret, OR: [{ totpLastCounter: null }, { totpLastCounter: { lt: counter } }] },
      data: { totpLastCounter: counter },
    });
    return { code: accepted.count ? "MFA_OK" : "MFA_INVALID" } as const;
  }

  if (!enrollmentCode) return { code: "MFA_ENROLLMENT_REQUIRED" } as const;
  if (!isActionCode(enrollmentCode)) return { code: "MFA_ENROLLMENT_INVALID" } as const;
  const criteria = { tokenHash: hashToken(enrollmentCode), userId: user.id, purpose: "STAFF_ENROLLMENT" };
  const enrollment = await prisma.authActionToken.findFirst({
    where: { ...criteria, expiresAt: { gt: new Date() } }, select: { tokenHash: true },
  });
  if (!enrollment) return { code: "MFA_ENROLLMENT_INVALID" } as const;
  const secret = encodeBase32(createHmac("sha256", mfaKey())
    .update(JSON.stringify(["staff-enrollment", user.id, enrollmentCode])).digest().subarray(0, 20));
  if (!otp) return { code: "MFA_SETUP_CODE", secret } as const;

  const counter = verifyCounter(secret, otp, null);
  if (counter === null) return { code: "MFA_INVALID" } as const;
  const enrolled = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;
    const consumed = await tx.authActionToken.deleteMany({ where: { ...criteria, expiresAt: { gt: new Date() } } });
    if (!consumed.count) return false;
    const changed = await tx.user.updateMany({
      where: { ...identity, totpSecret: null },
      data: { totpSecret: encryptSecret(secret, user.id), totpLastCounter: counter },
    });
    if (!changed.count) return false;
    await tx.auditEvent.create({ data: { actorId: user.id, action: "STAFF_MFA_ENROLLED", targetType: "USER", targetId: user.id } });
    return true;
  });
  return { code: enrolled ? "MFA_OK" : "MFA_ENROLLMENT_INVALID" } as const;
}
