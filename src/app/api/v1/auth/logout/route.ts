import { NextResponse } from "next/server";
import { allowsWebOrigin, clearSessionCookie, revokeSession } from "@/lib/auth";

export async function POST(request: Request) {
  if (!allowsWebOrigin(request)) return NextResponse.json({ error: "এই অনুরোধটি অনুমোদিত নয়।" }, { status: 403 });
  try {
    const clearCookie = await revokeSession(request);
    const response = NextResponse.json(
      { success: true, message: "লগআউট সফল হয়েছে।" },
      { headers: { "Cache-Control": "no-store" } },
    );
    if (clearCookie) clearSessionCookie(response);
    return response;
  } catch {
    console.error("Session revocation failed");
    return NextResponse.json({ error: "লগআউট সম্পন্ন হয়নি। আবার চেষ্টা করুন।" }, { status: 503 });
  }
}
