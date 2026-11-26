import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (admin?.role !== "ADMIN" || admin.status !== "ACTIVE") {
      return NextResponse.json({ error: "শুধু সক্রিয় অ্যাডমিন নোটিশ প্রকাশ করতে পারবেন।" }, { status: 403 });
    }

    const input = await request.json().catch(() => null);
    const title = typeof input?.title === "string" ? input.title.trim() : "";
    const body = typeof input?.body === "string" ? input.body.trim() : "";
    if (!title || !body || title.length > 120 || body.length > 2000 || title.includes("\0") || body.includes("\0")) {
      return NextResponse.json({ error: "শিরোনাম ও নোটিশের লেখা সঠিকভাবে দিন।" }, { status: 400 });
    }

    await prisma.memberNotice.create({ data: { title, body, publishedAt: new Date() } });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Notice publish error:", error);
    return NextResponse.json({ error: "নোটিশ প্রকাশ করা যায়নি।" }, { status: 500 });
  }
}
