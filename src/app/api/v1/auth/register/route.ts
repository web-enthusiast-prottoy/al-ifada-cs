import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  allowsWebOrigin, hashPassword, isValidNewPassword, normalizePhone, phoneVariants,
  setSessionCookie, signInProfile, startSession,
} from "@/lib/auth";
import { authThrottle } from "@/lib/auth-throttle";
import { nextMemberIdentifiers } from "@/lib/member-identifiers";

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    if (!allowsWebOrigin(request)) return error("এই অনুরোধটি অনুমোদিত নয়।", 403);
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return error("আবেদনের তথ্য সঠিকভাবে দিন।", 400);

    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const cleanPhone = typeof body.phone === "string" && body.phone.length <= 40 ? normalizePhone(body.phone) : "";
    const password = body.password;
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const proxyName = typeof body.proxyName === "string" ? body.proxyName.trim() : "";
    const gender = body.gender ?? "male";
    const fundType = body.fundType ?? "INVESTMENT";
    const shares = body.activeShares ?? 1;
    if (!fullName || fullName.length > 200 || fullName.includes("\0") || !/^01[3-9]\d{8}$/.test(cleanPhone)) {
      return error("নাম ও ১১ অঙ্কের মোবাইল নম্বর সঠিকভাবে দিন।", 400);
    }
    if (!isValidNewPassword(password)) {
      return error("পাসওয়ার্ডে কমপক্ষে ৮টি অক্ষর ব্যবহার করুন এবং খুব দীর্ঘ পাসওয়ার্ড এড়িয়ে চলুন।", 400);
    }
    if (body.address != null && (!address || address.length > 500 || address.includes("\0"))) {
      return error("৫০০ অক্ষরের মধ্যে আপনার বর্তমান ঠিকানা লিখুন।", 400);
    }
    if (!["male", "female"].includes(gender) || !["SAVINGS", "INVESTMENT"].includes(fundType)
      || typeof shares !== "number" || !Number.isInteger(shares) || shares < 1 || shares > 2147483647
      || (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))
      || proxyName.length > 200 || proxyName.includes("\0")) {
      return error("সদস্যপদের তথ্য সঠিকভাবে দিন।", 400);
    }

    const limited = await authThrottle("register", request, cleanPhone);
    if (limited) return limited;
    const existing = await prisma.user.findFirst({ where: { phone: { in: phoneVariants(cleanPhone) } }, select: { id: true } });
    const duplicate = () => error("এই নম্বরের আবেদন বা অ্যাকাউন্ট নিয়ে সহায়তার জন্য কার্যালয়ে যোগাযোগ করুন।", 409);
    if (existing) return duplicate();

    const passwordHash = await hashPassword(password);
    const year = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", year: "numeric" }).format(new Date()));

    for (let attempt = 0; attempt < 3; attempt++) {
      const members = await prisma.user.findMany({ where: { role: "MEMBER" }, select: { memberId: true, passbookNumber: true } });
      const { memberId, passbookNumber } = nextMemberIdentifiers(members, year);
      try {
        const { user, session } = await prisma.$transaction(async (tx) => {
          const user = await tx.user.create({ data: {
            memberId, fullName, phone: cleanPhone, email: email || null, address: address || null, passwordHash, gender,
            proxyMemberId: proxyName || null, fundType, activeShares: shares, monthlyCommitment: shares * 1000,
            passbookNumber, role: "MEMBER", status: "PENDING",
          } });
          return { user, session: await startSession(tx, user) };
        });
        const response = NextResponse.json({
          success: true, message: "সদস্যপদের আবেদন জমা হয়েছে। কার্যালয়ে যাচাইয়ের পরবর্তী ধাপ প্রোফাইলে দেখুন।",
          token: session.token, memberId: user.memberId, passbookNumber: user.passbookNumber, user: signInProfile(user),
        });
        setSessionCookie(response, session);
        return response;
      } catch (issue) {
        if (!(issue && typeof issue === "object" && "code" in issue && issue.code === "P2002")) throw issue;
        if (await prisma.user.findUnique({ where: { phone: cleanPhone }, select: { id: true } })) return duplicate();
      }
    }
    return error("সদস্য নম্বর তৈরি করা যায়নি। পুনরায় চেষ্টা করুন।", 503);
  } catch {
    console.error("Member registration failed");
    return error("সার্ভারে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।", 500);
  }
}
