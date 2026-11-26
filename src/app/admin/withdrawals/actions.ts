"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "../admin-session";
import { prisma } from "@/lib/prisma";

export async function reviewWithdrawal(_previous: string | null, data: FormData): Promise<string | null> {
  const admin = await getAdminSession();
  if (admin?.role !== "ADMIN" || admin.status !== "ACTIVE") return "শুধু সক্রিয় অ্যাডমিন আবেদন পর্যালোচনা করতে পারবেন।";

  const id = data.get("id");
  const rawNote = data.get("note");
  const reviewNote = typeof rawNote === "string" ? rawNote.trim() : "";
  if (typeof id !== "string" || !id || !reviewNote || reviewNote.length > 500 || reviewNote.includes("\0")) {
    return "সদস্যকে জানানোর জন্য ৫০০ অক্ষরের মধ্যে পরবর্তী পদক্ষেপ লিখুন।";
  }

  try {
    const result = await prisma.withdrawalRequest.updateMany({
      where: { id, status: "PENDING" },
      data: { status: "REVIEWED", reviewNote, reviewedAt: new Date() },
    });
    if (!result.count) return "আবেদনটি আগেই পর্যালোচনা করা হয়েছে। পাতা হালনাগাদ করুন।";
    revalidatePath("/admin/withdrawals");
    return null;
  } catch (error) {
    console.error("Withdrawal review error:", error);
    return "পর্যালোচনার তথ্য সংরক্ষণ করা যায়নি।";
  }
}
