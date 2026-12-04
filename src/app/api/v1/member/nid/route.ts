import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
  if (user.role !== "MEMBER" || user.status !== "PENDING") {
    return NextResponse.json({ error: "এই সদস্য হিসাবের পরিচয় যাচাই প্রয়োজন নেই।" }, { status: 403 });
  }

  return NextResponse.json(
    { error: "পরিচয় যাচাইয়ের জন্য সদস্য আইডিসহ আল-ইফাদা কার্যালয়ে যোগাযোগ করুন।" },
    { status: 503, headers: { "Cache-Control": "private, no-store" } },
  );
}
