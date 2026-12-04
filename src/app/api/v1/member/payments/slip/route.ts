import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getSignedObjectUrl, hasObject, uploadObject } from "@/lib/object-storage";
import { isOwnedPaymentSlip, paymentSlipMaxBytes } from "@/lib/payment-reconciliation";

const allowedTypes = {
  "image/jpeg": { ext: "jpg", matches: (bytes: Buffer) => bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) },
  "image/png": { ext: "png", matches: (bytes: Buffer) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/webp": { ext: "webp", matches: (bytes: Buffer) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" },
  "application/pdf": { ext: "pdf", matches: (bytes: Buffer) => bytes.toString("ascii", 0, 5) === "%PDF-" },
};
const sizeError = "ফাইলের আকার সর্বোচ্চ ৪ মেগাবাইট হতে পারবে।";
const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
    if (user.role !== "MEMBER" || user.status !== "ACTIVE") {
      return NextResponse.json({ error: "স্লিপ আপলোড করতে সদস্যপদ সক্রিয় হতে হবে।" }, { status: 403 });
    }
    if (Number(request.headers.get("content-length")) > paymentSlipMaxBytes + 65_536) {
      return NextResponse.json({ error: sizeError }, { status: 413 });
    }

    const formData = await request.formData().catch(() => null);
    const file = formData?.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "পেমেন্ট স্লিপ ফাইল নির্বাচন করুন।" }, { status: 400 });
    if (file.size <= 0 || file.size > paymentSlipMaxBytes) return NextResponse.json({ error: sizeError }, { status: 413 });

    const bytes = Buffer.from(await file.arrayBuffer());
    const format = Object.hasOwn(allowedTypes, file.type) ? allowedTypes[file.type as keyof typeof allowedTypes] : null;
    if (!format?.matches(bytes)) {
      return NextResponse.json({ error: "সঠিক JPG, PNG, WebP বা PDF ফাইল আপলোড করুন।" }, { status: 400 });
    }

    const key = `slips/${user.id}/${randomUUID()}.${format.ext}`;
    await uploadObject(key, bytes, file.type, "private, no-store");
    const url = await getSignedObjectUrl(key, 300, `payment-slip.${format.ext}`);
    return NextResponse.json({ success: true, key, url }, { status: 201, headers });
  } catch (error) {
    console.error("Slip upload error:", error);
    return NextResponse.json({ error: "পেমেন্ট স্লিপ আপলোড করা যায়নি।" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });

    const key = new URL(request.url).searchParams.get("key")?.trim() || "";
    if (user.role !== "MEMBER" || !["ACTIVE", "PENDING"].includes(user.status) || !isOwnedPaymentSlip(key, user.id)) {
      return NextResponse.json({ error: "এই ফাইল দেখার অনুমতি নেই।" }, { status: 403 });
    }
    if (!(await hasObject(key))) return NextResponse.json({ error: "পেমেন্ট স্লিপ পাওয়া যায়নি।" }, { status: 404 });
    const url = await getSignedObjectUrl(key, 300, `payment-slip.${key.split(".").at(-1)}`);
    return NextResponse.json({ success: true, key, url }, { headers });
  } catch (error) {
    console.error("Slip signed URL error:", error);
    return NextResponse.json({ error: "স্লিপ লিংক তৈরি করা যায়নি।" }, { status: 500 });
  }
}
