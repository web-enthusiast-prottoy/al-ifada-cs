import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getSignedObjectUrl, uploadObject } from "@/lib/object-storage";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
  if (user.role !== "MEMBER" || user.status !== "ACTIVE") {
    return NextResponse.json({ error: "স্লিপ আপলোড করতে আগে NID যাচাই সম্পন্ন করুন।" }, { status: 403 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "পেমেন্ট স্লিপ ফাইল নির্বাচন করুন।" }, { status: 400 });
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json({ error: "শুধুমাত্র JPG, PNG, WebP বা PDF ফাইল আপলোড করা যাবে।" }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "ফাইলের আকার সর্বোচ্চ ৫ মেগাবাইট হতে পারবে।" }, { status: 400 });
  }

  try {
    const key = `slips/${user.id}/${randomUUID()}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    await uploadObject(key, bytes, file.type);
    const url = await getSignedObjectUrl(key);
    return NextResponse.json({ success: true, key, url }, { status: 201 });
  } catch (error) {
    console.error("Slip upload error:", error);
    return NextResponse.json({ error: "পেমেন্ট স্লিপ আপলোড করা যায়নি।" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });

  const key = new URL(request.url).searchParams.get("key")?.trim() || "";
  if (!key.startsWith("slips/")) {
    return NextResponse.json({ error: "সঠিক ফাইল কী দিন।" }, { status: 400 });
  }

  const isPrivileged = user.role === "ADMIN" || user.role === "MANAGER";
  if (!isPrivileged && !key.startsWith(`slips/${user.id}/`)) {
    return NextResponse.json({ error: "এই ফাইল দেখার অনুমতি নেই।" }, { status: 403 });
  }

  try {
    const url = await getSignedObjectUrl(key);
    return NextResponse.json(
      { success: true, key, url },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Slip signed URL error:", error);
    return NextResponse.json({ error: "স্লিপ লিংক তৈরি করা যায়নি।" }, { status: 500 });
  }
}
