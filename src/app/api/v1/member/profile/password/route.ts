import { NextResponse } from "next/server";
import { comparePassword, getAuthenticatedUser, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অনুগ্রহ করে লগইন করুন।" }, { status: 401 });
    if (user.role !== "MEMBER" || !["PENDING", "ACTIVE"].includes(user.status)) {
      return NextResponse.json({ error: "এই অ্যাকাউন্টে পাসওয়ার্ড পরিবর্তন করা যাবে না।" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const currentPassword = body?.currentPassword;
    const newPassword = body?.newPassword;
    if (typeof currentPassword !== "string" || !currentPassword || currentPassword.length > 1024
      || typeof newPassword !== "string" || newPassword.length < 8
      || Buffer.byteLength(newPassword, "utf8") > 72) {
      return NextResponse.json({ error: "নতুন পাসওয়ার্ডে কমপক্ষে ৮টি অক্ষর ব্যবহার করুন এবং খুব দীর্ঘ পাসওয়ার্ড এড়িয়ে চলুন।" }, { status: 400 });
    }

    const credentials = await prisma.user.findUnique({
      where: { id: user.id }, select: { passwordHash: true },
    });
    if (!credentials || !(await comparePassword(currentPassword, credentials.passwordHash))) {
      return NextResponse.json({ error: "বর্তমান পাসওয়ার্ড সঠিক নয়।" }, { status: 400 });
    }
    if (await comparePassword(newPassword, credentials.passwordHash)) {
      return NextResponse.json({ error: "বর্তমান পাসওয়ার্ড থেকে আলাদা একটি পাসওয়ার্ড দিন।" }, { status: 400 });
    }

    const passwordHash = await hashPassword(newPassword);
    const updated = await prisma.user.updateMany({
      where: { id: user.id, role: "MEMBER", status: { in: ["PENDING", "ACTIVE"] }, passwordHash: credentials.passwordHash },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    });
    if (!updated.count) {
      return NextResponse.json({ error: "আবার লগইন করে চেষ্টা করুন।" }, { status: 409 });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.delete("acs_token");
    return response;
  } catch (error) {
    console.error("Member password update failed:", error);
    return NextResponse.json({ error: "পাসওয়ার্ড পরিবর্তন করা যায়নি।" }, { status: 500 });
  }
}
