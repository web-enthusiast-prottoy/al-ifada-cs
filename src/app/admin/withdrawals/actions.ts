"use server";

import { revalidatePath } from "next/cache";
import { decideWithdrawal, parseWithdrawalDecision, withdrawalIdPattern } from "@/lib/withdrawals";
import { getAdminSession } from "../admin-session";

export async function reviewWithdrawal(_previous: string | null, data: FormData): Promise<string | null> {
  const admin = await getAdminSession();
  if (admin?.role !== "ADMIN" || admin.status !== "ACTIVE") return "শুধু সক্রিয় অ্যাডমিন আবেদন পর্যালোচনা করতে পারবেন।";

  const id = data.get("id");
  if (typeof id !== "string" || !withdrawalIdPattern.test(id)) return "আবেদন নির্বাচন করুন।";
  const decision = parseWithdrawalDecision({
    decision: data.get("decision"), note: data.get("note"), payoutReference: data.get("payoutReference"),
    payoutConfirmed: data.get("payoutConfirmed") === "yes",
  });
  if ("error" in decision) return decision.error;

  try {
    const result = await decideWithdrawal(id, admin.id, decision);
    if (result) return result.error;
    revalidatePath("/admin/withdrawals");
    revalidatePath("/member");
    return null;
  } catch (error) {
    console.error("Withdrawal review error:", error);
    return "পর্যালোচনার তথ্য সংরক্ষণ করা যায়নি।";
  }
}
