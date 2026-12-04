import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { ProfitDistributionError } from "@/lib/profit-distributions";

export function profitResponse(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function getProfitAdmin(request: Request) {
  const admin = await getAuthenticatedUser(request);
  if (admin?.role !== "ADMIN" || admin.status !== "ACTIVE") {
    throw new ProfitDistributionError(403, "শুধু সক্রিয় অ্যাডমিন এই কাজ করতে পারবেন।");
  }
  return admin;
}

export function profitErrorResponse(error: unknown) {
  if (error instanceof ProfitDistributionError) return profitResponse({ error: error.message }, error.status);
  console.error("Profit distribution operation failed:", error);
  return profitResponse({ error: "লভ্যাংশের কাজটি সম্পন্ন হয়নি। আবার চেষ্টা করুন।" }, 500);
}

export function profitPageNumber(request: Request) {
  const raw = new URL(request.url).searchParams.get("page") ?? "1";
  if (!/^[1-9]\d{0,5}$/.test(raw)) throw new ProfitDistributionError(400, "সঠিক পৃষ্ঠা বেছে নিন।");
  return Number(raw);
}
