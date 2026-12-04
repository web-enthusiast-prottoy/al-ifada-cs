import { NextResponse } from "next/server";
import {
  allowsWebOrigin, comparePassword, dummyPasswordHash, isStaffRole, normalizePhone, phoneVariants,
  setSessionCookie, signInProfile, startSession,
} from "@/lib/auth";
import { authThrottle } from "@/lib/auth-throttle";
import { prisma } from "@/lib/prisma";
import { verifyStaffMfa } from "@/lib/staff-mfa";

const messages = {
  MFA_REQUIRED: "অথেন্টিকেটর অ্যাপের ছয় অঙ্কের কোড লিখুন।",
  MFA_ENROLLMENT_REQUIRED: "প্রথমবার লগইনের জন্য অফিস থেকে পাওয়া সেটআপ কোড লিখুন।",
  MFA_ENROLLMENT_INVALID: "সেটআপ কোডটি ভুল বা মেয়াদ শেষ হয়েছে। অফিসে যোগাযোগ করুন।",
  MFA_SETUP_CODE: "অথেন্টিকেটর অ্যাপে চাবিটি যোগ করে ছয় অঙ্কের কোড লিখুন।",
  MFA_INVALID: "অথেন্টিকেটর কোডটি ভুল বা আগে ব্যবহৃত হয়েছে। নতুন কোড দিয়ে চেষ্টা করুন।",
};

function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    if (!allowsWebOrigin(request)) return json({ error: "এই অনুরোধটি অনুমোদিত নয়।" }, 403);
    const body = await request.json().catch(() => null);
    const rawPhone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const password = body?.password;
    if (!rawPhone || rawPhone.length > 40 || typeof password !== "string" || !password || Buffer.byteLength(password) > 1024) {
      return json({ error: "মোবাইল নম্বর ও পাসওয়ার্ড প্রদান করুন।" }, 400);
    }

    const phone = normalizePhone(rawPhone);
    const limited = await authThrottle("login", request, phone);
    if (limited) return limited;
    const matching = await prisma.user.findMany({ where: { phone: { in: [...phoneVariants(phone), rawPhone] } } });
    const user = matching.find((candidate) => candidate.phone === rawPhone) ?? (matching.length === 1 ? matching[0] : null);
    if (!(await comparePassword(password, user?.passwordHash ?? dummyPasswordHash)) || !user) {
      return json({ error: "মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।" }, 401);
    }

    const staff = isStaffRole(user.role);
    if (staff) {
      if (user.status !== "ACTIVE") return json({ error: "এই প্রশাসনিক অ্যাকাউন্ট সক্রিয় নেই।" }, 403);
      if (body.client === "member-app") return json({ error: "প্রশাসনিক কাজের জন্য ওয়েবসাইটে লগইন করুন।" }, 403);
      const otp = typeof body.otp === "string" && body.otp.length <= 10 ? normalizePhone(body.otp) : "";
      const enrollmentCode = typeof body.enrollmentCode === "string" && body.enrollmentCode.length <= 60 ? body.enrollmentCode.trim() : "";
      const verified = await verifyStaffMfa(user, otp, enrollmentCode);
      if (verified.code !== "MFA_OK") return json({ ...verified, error: messages[verified.code] }, 428);
    }

    const session = await startSession(prisma, user, staff);
    const response = json({ success: true, message: "লগইন সফল হয়েছে।", token: session.token, user: signInProfile(user) });
    setSessionCookie(response, session);
    return response;
  } catch {
    console.error("Login request failed");
    return json({ error: "সার্ভারে সমস্যা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।" }, 500);
  }
}
