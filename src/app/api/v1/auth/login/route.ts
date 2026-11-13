import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, signToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone, password } = body;

    if (!phone || !password) {
      return NextResponse.json(
        { error: "মোবাইল নম্বর ও পাসওয়ার্ড প্রদান করুন।" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { phone: phone.trim() },
    });

    if (!user) {
      return NextResponse.json(
        { error: "এই মোবাইল নম্বরে কোন সদস্য অ্যাকাউন্ট পাওয়া যায়নি।" },
        { status: 401 }
      );
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: "ভুল পাসওয়ার্ড। পুনরায় চেষ্টা করুন।" },
        { status: 401 }
      );
    }

    // Generate JWT token (compatible with both Web and Mobile App)
    const token = signToken({
      userId: user.id,
      memberId: user.memberId,
      phone: user.phone,
      role: user.role,
      fundType: user.fundType,
    });

    const response = NextResponse.json({
      success: true,
      message: "লগইন সফল হয়েছে।",
      token, // Mobile App consumes this Bearer token
      user: {
        id: user.id,
        memberId: user.memberId,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        role: user.role,
        fundType: user.fundType,
        activeShares: user.activeShares,
        monthlyCommitment: user.monthlyCommitment,
        passbookNumber: user.passbookNumber,
      },
    });

    // Set HTTP-only cookie for web client
    response.cookies.set("acs_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login API error:", error);
    return NextResponse.json(
      { error: "সার্ভারে সমস্যা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
