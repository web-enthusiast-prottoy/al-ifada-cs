import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অনুগ্রহ করে লগইন করুন।" }, { status: 401 });
    if (user.role !== "MEMBER" || user.status !== "PENDING") {
      return NextResponse.json({ error: "এই অ্যাকাউন্টে নাম ও জন্মতারিখ পরিবর্তন করা যাবে না।" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const dateOfBirth = body?.dateOfBirth;
    const date = typeof dateOfBirth === "string" ? new Date(`${dateOfBirth}T00:00:00Z`) : null;
    const validDate = dateOfBirth === null || (typeof dateOfBirth === "string" && date
      && /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) && Number.isFinite(date.getTime())
      && date.toISOString().slice(0, 10) === dateOfBirth && date < new Date());
    if (!fullName || fullName.length > 120 || !validDate) {
      return NextResponse.json({ error: "সঠিক নাম ও জন্মতারিখ দিন।" }, { status: 400 });
    }

    const updated = await prisma.user.updateMany({
      where: { id: user.id, role: "MEMBER", status: "PENDING" },
      data: { fullName, dateOfBirth: dateOfBirth as string | null },
    });
    if (!updated.count) {
      return NextResponse.json({ error: "এই অ্যাকাউন্টে নাম ও জন্মতারিখ পরিবর্তন করা যাবে না।" }, { status: 403 });
    }
    return NextResponse.json({ member: { fullName, dateOfBirth } });
  } catch (error) {
    console.error("Member profile update failed:", error);
    return NextResponse.json({ error: "পরিবর্তন সংরক্ষণ করা যায়নি।" }, { status: 500 });
  }
}
