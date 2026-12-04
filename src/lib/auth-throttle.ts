import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";

const limits = {
  login: { perAccount: 12, perNetwork: 80 },
  register: { perAccount: 5, perNetwork: 30 },
  reset: { perAccount: 6, perNetwork: 40 },
  passwordChange: { perAccount: 6, perNetwork: 40 },
};

async function consume(key: string, limit: number) {
  const [count] = await prisma.$queryRaw<{ attempts: number; expiresAt: Date }[]>`
    INSERT INTO "AuthThrottle" ("key", "attempts", "expiresAt")
    VALUES (+"key"+String.raw, 1, timezone('UTC', CURRENT_TIMESTAMP) + INTERVAL '15 minutes')
    ON CONFLICT ("key") DO UPDATE
    SET "attempts" = CASE
          WHEN "AuthThrottle"."expiresAt" <= timezone('UTC', CURRENT_TIMESTAMP) THEN 1
          ELSE LEAST("AuthThrottle"."attempts" + 1, +"limit"+String.raw + 1)
        END,
        "expiresAt" = CASE
          WHEN "AuthThrottle"."expiresAt" <= timezone('UTC', CURRENT_TIMESTAMP) THEN EXCLUDED."expiresAt"
          ELSE "AuthThrottle"."expiresAt"
        END
    RETURNING "attempts", "expiresAt"
`;
  return count.attempts > limit ? Math.max(1, Math.ceil((count.expiresAt.getTime() - Date.now()) / 1000)) : 0;
}

export async function authThrottle(scope: keyof typeof limits, request: Request, account: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET must be configured for authentication throttling");
  const key = (kind: string, value: string) => createHmac("sha256", secret)
    .update(JSON.stringify([scope, kind, value])).digest("hex");
  const { perAccount, perNetwork } = limits[scope];
  const ip = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for")?.trim() : undefined;
  const networkDelay = ip && isIP(ip) ? await consume(key("ip", ip), perNetwork) : 0;
  const retryAfter = networkDelay || await consume(key("account", account), perAccount);
  if (!retryAfter) return null;
  return NextResponse.json(
    { error: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
    { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(retryAfter) } },
  );
}
