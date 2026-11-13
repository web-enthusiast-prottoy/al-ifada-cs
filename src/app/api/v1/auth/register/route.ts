import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      fullName,
      phone,
      email,
      password,
      gender,
      proxyName,
      fundType,
      activeShares,
    } = body;

    if (!fullName || !phone || !password) {
      return NextResponse.json(
        { error: "নাম, মোবাইল নম্বর এবং পাসওয়ার্ড প্রদান করা আবশ্যক।" },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { phone: phone.trim() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "এই মোবাইল নম্বরে ইতোমধ্যে একটি আবেদন বা অ্যাকাউন্ট রয়েছে।" },
        { status: 409 }
      );
    }

    const sharesCount = Math.max(1, parseInt(activeShares, 10) || 1);
    const monthlyCommitment = sharesCount * 1000;
    const passwordHash = await hashPassword(password);

    // Count existing members to generate sequential Member ID
    const totalCount = await prisma.user.count();
    const memberId = `ACS-2026-${String(totalCount + 1).padStart(4, "0")}`;
    const passbookNumber = `PB-${String(totalCount + 1).padStart(3, "0")}`;

    const newUser = await prisma.user.create({
      data: {
        memberId,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email ? email.trim() : null,
        passwordHash,
        gender: gender || "male",
        fundType: fundType === "SAVINGS" ? "SAVINGS" : "INVESTMENT",
        activeShares: sharesCount,
        monthlyCommitment,
        passbookNumber,
        status: "PENDING", // Requires Admin approval
      },
    });

    return NextResponse.json({
      success: true,
      message: "সদস্য আবেদন সফলভাবে জমা হয়েছে। পরিচালনা পরিষদ যাচাই শেষে অ্যাকাউন্ট সক্রিয় করবেন।",
      memberId: newUser.memberId,
    });
  } catch (error) {
    console.error("Register API error:", error);
    return NextResponse.json(
      { error: "সার্ভারে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
