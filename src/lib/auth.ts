import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { prisma } from "./prisma";

const sessionCookie = "acs_token";
const memberSessionSeconds = 7 * 24 * 60 * 60;
const staffSessionSeconds = 8 * 60 * 60;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

const profileSelect = {
  id: true, memberId: true, fullName: true, dateOfBirth: true, phone: true, email: true, role: true, fundType: true,
  activeShares: true, monthlyCommitment: true, passbookNumber: true, passbookFeePaid: true, status: true,
  joinedDate: true, sessionVersion: true,
} satisfies Prisma.UserSelect;

export const dummyPasswordHash = "$2b$10$PtG/QH/thE8324EdxQAFmufGjuami.SiNyN6izQN..t1/T4Y3efm.";
export const isStaffRole = (role: string) => role === "ADMIN" || role === "MANAGER";
export const isActionCode = (token: string) => tokenPattern.test(token);
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function signInProfile(user: Prisma.UserGetPayload<{ select: typeof profileSelect }>) {
  const { id, memberId, fullName, phone, email, role, status, fundType, activeShares, passbookNumber } = user;
  return { id, memberId, fullName, phone, email, role, status, fundType, activeShares, passbookNumber,
    monthlyCommitment: Number(user.monthlyCommitment) };
}

export function normalizePhone(phone: string) {
  return phone.trim().replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6))
    .replace(/[\s()-]/g, "").replace(/^(?:\+?88)(01[3-9]\d{8})$/, "$1");
}

export function phoneVariants(normalized: string) {
  return [normalized, "+88" + normalized, "88" + normalized];
}

export function isValidNewPassword(value: unknown): value is string {
  return typeof value === "string" && value.trim().length >= 8 && Buffer.byteLength(value, "utf8") <= 72;
}

export function hashPassword(plain: string) {
  return bcrypt.hash(plain, 10);
}

export function comparePassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

export async function startSession(
  db: Prisma.TransactionClient,
  user: { id: string; sessionVersion: number; role: string },
  staffVerified = false,
) {
  const staff = isStaffRole(user.role);
  if (staff && !staffVerified) throw new Error("Staff sign-in requires MFA");
  const token = randomBytes(32).toString("base64url");
  const maxAge = staff ? staffSessionSeconds : memberSessionSeconds;
  await db.authSession.create({ data: {
    id: hashToken(token), userId: user.id, version: user.sessionVersion, staffVerified: staff,
    expiresAt: new Date(Date.now() + maxAge * 1000),
  } });
  return { token, maxAge };
}

export function setSessionCookie(response: NextResponse, session: { token: string; maxAge: number }) {
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(sessionCookie, session.token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: session.maxAge, path: "/",
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  response.cookies.delete(sessionCookie);
}

export function allowsWebOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

async function getSessionId(request?: Request) {
  const authorization = request?.headers.get("authorization");
  const token = authorization == null
    ? (await cookies()).get(sessionCookie)?.value
    : authorization.match(/^Bearer ([^\s]+)$/i)?.[1];
  return token && tokenPattern.test(token) ? hashToken(token) : null;
}

export async function revokeSession(request: Request) {
  const id = await getSessionId(request);
  if (id) await prisma.authSession.deleteMany({ where: { id } });
  if (!request.headers.has("authorization")) return true;
  const cookie = (await cookies()).get(sessionCookie)?.value;
  return Boolean(id && cookie && hashToken(cookie) === id);
}

export async function getAuthenticatedUser(request?: Request) {
  const id = await getSessionId(request);
  if (!id) return null;
  const session = await prisma.authSession.findUnique({
    where: { id }, select: { expiresAt: true, version: true, staffVerified: true, user: { select: profileSelect } },
  });
  if (!session || session.expiresAt.getTime() <= Date.now()) return null;
  const { sessionVersion, ...profile } = session.user;
  if (session.version !== sessionVersion || (isStaffRole(profile.role) && (!session.staffVerified || profile.status !== "ACTIVE"))) {
    return null;
  }
  return { ...profile, monthlyCommitment: Number(profile.monthlyCommitment) };
}
