import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken } from "@/lib/auth";
import { nextMemberIdentifiers } from "@/lib/member-identifiers";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      fullName,
      phone,
      email,
      address,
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

    const cleanPhone = phone.trim();
    const cleanAddress = typeof address === "string" ? address.trim() : "";

    if (address !== undefined && (!cleanAddress || cleanAddress.length > 500 || cleanAddress.includes("\0"))) {
      return NextResponse.json(
        { error: "৫০০ অক্ষরের মধ্যে আপনার বর্তমান ঠিকানা লিখুন।" },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { phone: cleanPhone },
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
    const year = Number(new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka", year: "numeric",
    }).format(new Date()));

    let newUser;
    for (let attempt = 0; attempt < 3; attempt++) {
      const members = await prisma.user.findMany({
        where: { role: "MEMBER" },
        select: { memberId: true, passbookNumber: true },
      });
      const { memberId, passbookNumber } = nextMemberIdentifiers(members, year);
      try {
        newUser = await prisma.user.create({
          data: {
            memberId,
            fullName: fullName.trim(),
            phone: cleanPhone,
            email: email ? email.trim() : null,
            address: cleanAddress || null,
            passwordHash,
            gender: gender || "male",
            proxyMemberId: proxyName ? proxyName.trim() : null,
            fundType: fundType === "SAVINGS" ? "SAVINGS" : "INVESTMENT",
            activeShares: sharesCount,
            monthlyCommitment,
            passbookNumber,
            status: "PENDING",
          },
        });
        break;
      } catch (error) {
        if (!(error && typeof error === "object" && "code" in error && error.code === "P2002")) throw error;
      }
    }
    if (!newUser) {
      return NextResponse.json({ error: "সদস্য নম্বর তৈরি করা যায়নি। পুনরায় চেষ্টা করুন।" }, { status: 503 });
    }

    const token = signToken({
      userId: newUser.id,
      memberId: newUser.memberId,
      phone: newUser.phone,
      role: newUser.role,
      fundType: newUser.fundType,
    });
    const response = NextResponse.json({
      success: true,
      message: "সদস্য হিসাব তৈরি হয়েছে। NID যাচাই সম্পন্ন করুন।",
      token,
      memberId: newUser.memberId,
      passbookNumber: newUser.passbookNumber,
      user: {
        id: newUser.id,
        memberId: newUser.memberId,
        fullName: newUser.fullName,
        phone: newUser.phone,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
        fundType: newUser.fundType,
        activeShares: newUser.activeShares,
        monthlyCommitment: newUser.monthlyCommitment,
        passbookNumber: newUser.passbookNumber,
      },
    });
    response.cookies.set("acs_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Register API error:", error);
    return NextResponse.json(
      { error: "সার্ভারে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
