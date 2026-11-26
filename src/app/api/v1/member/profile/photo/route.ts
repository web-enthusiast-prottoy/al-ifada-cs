import { NextResponse } from "next/server";
import sharp from "sharp";
import { getAuthenticatedUser } from "@/lib/auth";
import { deleteObject, getSignedObjectUrl, hasObject, uploadObject } from "@/lib/object-storage";

const maxBytes = 20_000;
const maxEdge = 256;
const sizeError = "ছবিটি ২০ কিলোবাইটের কম হতে হবে। ছোট একটি ছবি বেছে নিন।";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function withPhoto(request: Request, action: (key: string) => Promise<Response>) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return json({ error: "অনুগ্রহ করে লগইন করুন।" }, 401);
    if (user.role !== "MEMBER" || !["ACTIVE", "PENDING"].includes(user.status)) {
      return json({ error: "এই সদস্য হিসাবের ছবি পরিবর্তন করা যাবে না।" }, 403);
    }

    return await action(`member-photos/${user.id}.webp`);
  } catch (error) {
    console.error("Member photo operation failed:", error);
    return json({ error: "প্রোফাইল ছবির কাজটি সম্পন্ন হয়নি। আবার চেষ্টা করুন।" }, 500);
  }
}

export function GET(request: Request) {
  return withPhoto(request, async (key) => json({ url: await hasObject(key) ? await getSignedObjectUrl(key) : null }));
}

export function POST(request: Request) {
  return withPhoto(request, async (key) => {
    if (Number(request.headers.get("content-length")) > maxBytes + 4096) return json({ error: sizeError }, 413);
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File) || !file.size || file.type !== "image/webp") {
      return json({ error: "একটি সঠিক প্রোফাইল ছবি বেছে নিন।" }, 400);
    }
    if (file.size >= maxBytes) return json({ error: sizeError }, 413);

    let output: Buffer;
    try {
      const bytes = Buffer.from(await file.arrayBuffer());
      const image = sharp(bytes, { limitInputPixels: maxEdge * maxEdge, failOn: "warning" });
      const { format, width, height, pages } = await image.metadata();
      if (format !== "webp" || !width || width !== height || width > maxEdge || (pages ?? 1) > 1) {
        return json({ error: "একটি ছোট বর্গাকার ছবি বেছে নিন।" }, 400);
      }
      output = await image.webp({ quality: 72 }).toBuffer();
      if (output.length >= maxBytes) output = await image.webp({ quality: 45 }).toBuffer();
    } catch {
      return json({ error: "ছবিটি পড়া যায়নি। অন্য একটি ছবি বেছে নিন।" }, 400);
    }
    if (output.length >= maxBytes) return json({ error: sizeError }, 413);

    const url = await getSignedObjectUrl(key);
    await uploadObject(key, output, "image/webp", "private, no-store");
    return json({ url });
  });
}

export function DELETE(request: Request) {
  return withPhoto(request, async (key) => {
    await deleteObject(key);
    return json({ url: null });
  });
}
