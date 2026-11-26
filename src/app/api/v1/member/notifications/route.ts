import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { countUnread, listNotifications, markNotificationsRead } from "@/lib/member-notifications";

function response(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function getMember(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return response({ error: "অনুগ্রহ করে লগইন করুন।" }, 401);
  if (user.role !== "MEMBER") return response({ error: "সদস্য অ্যাক্সেস নেই।" }, 403);
  return user;
}

function parseDate(value: unknown) {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

export async function GET(request: NextRequest) {
  try {
    const member = await getMember(request);
    if (member instanceof Response) return member;
    const params = request.nextUrl.searchParams;
    if (params.get("summary") === "1") return response({ unread: await countUnread(member.id) });

    const filter = params.get("filter") ?? "all";
    if (filter !== "all" && filter !== "notices" && filter !== "activity") {
      return response({ error: "সঠিক ফিল্টার বেছে নিন।" }, 400);
    }
    const date = parseDate(params.get("before"));
    const id = params.get("id");
    if ((params.has("before") || id) && (!date || !id || id.length > 128)) {
      return response({ error: "পাতার তথ্য সঠিক নয়।" }, 400);
    }
    const through = new Date();
    const [feed, unread] = await Promise.all([
      listNotifications(member.id, filter, date && id ? { date, id } : undefined),
      countUnread(member.id),
    ]);
    return response({ ...feed, unread, through });
  } catch (error) {
    console.error("Member notifications load error:", error);
    return response({ error: "নোটিফিকেশন লোড করা যায়নি।" }, 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const member = await getMember(request);
    if (member instanceof Response) return member;
    const data = await request.json().catch(() => null);
    const through = parseDate(data?.through);
    if (typeof data?.id === "string" && data.id.length > 0 && data.id.length <= 128) {
      await markNotificationsRead(member.id, { id: data.id });
    } else if (through && through <= new Date()) {
      await markNotificationsRead(member.id, { through });
    } else {
      return response({ error: "নোটিফিকেশনের তথ্য সঠিক নয়।" }, 400);
    }
    return response({ unread: await countUnread(member.id) });
  } catch (error) {
    console.error("Member notifications update error:", error);
    return response({ error: "পঠিত অবস্থা সংরক্ষণ করা যায়নি।" }, 500);
  }
}
