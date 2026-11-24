import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

function jwtSecret() {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET must be configured");
  return process.env.JWT_SECRET;
}

export interface JWTPayload {
  userId: string;
  memberId: string;
  phone: string;
  role: string;
  fundType: string;
  sessionVersion?: number;
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, jwtSecret(), { expiresIn: "30d" });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, jwtSecret()) as JWTPayload;
  } catch {
    return null;
  }
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// Universal session resolver: checks Bearer header first (for mobile app), then cookies (for web)
export async function getAuthenticatedUser(request?: Request) {
  let token: string | undefined;

  if (request) {
    const authHeader = request.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
  }

  if (!token) {
    const cookieStore = await cookies();
    token = cookieStore.get("acs_token")?.value;
  }

  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      memberId: true,
      fullName: true,
      dateOfBirth: true,
      phone: true,
      email: true,
      role: true,
      fundType: true,
      activeShares: true,
      monthlyCommitment: true,
      passbookNumber: true,
      passbookFeePaid: true,
      status: true,
      joinedDate: true,
      sessionVersion: true,
    },
  });

  if (!user || user.sessionVersion !== (payload.sessionVersion ?? 0)) return null;
  const { sessionVersion, ...profile } = user;
  return profile;
}
