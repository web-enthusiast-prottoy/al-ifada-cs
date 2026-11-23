import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "অননুমোদিত।" }, { status: 401 });
  if (user.role !== "MEMBER" || user.status !== "PENDING") {
    return NextResponse.json({ error: "এই সদস্য হিসাবের NID যাচাই প্রয়োজন নেই।" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "সঠিক NID তথ্য দিন।" }, { status: 400 });
  }
  const nidNumber = typeof body.nidNumber === "string" ? body.nidNumber.trim() : "";
  const dateOfBirth = typeof body.dateOfBirth === "string" ? body.dateOfBirth.trim() : "";
  const birthDate = new Date(`${dateOfBirth}T00:00:00Z`);
  if (!/^\d{9,20}$/.test(nidNumber) || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)
    || Number.isNaN(birthDate.getTime()) || birthDate.toISOString().slice(0, 10) !== dateOfBirth
    || birthDate >= new Date()) {
    return NextResponse.json({ error: "NID নম্বর ও জন্মতারিখ সঠিকভাবে দিন।" }, { status: 400 });
  }

  return NextResponse.json(
    { error: "NID যাচাই এখন সম্পন্ন করা যাচ্ছে না। পরে আবার চেষ্টা করুন।" },
    { status: 503 }
  );
}
