import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getProfitReport } from "@/lib/admin-profit-report";
import { dhakaCalendar } from "@/lib/profit-report";

export async function GET(request: Request) {
  try {
    const admin = await getAuthenticatedUser(request);
    if (admin?.role !== "ADMIN" || admin.status !== "ACTIVE") {
      return NextResponse.json({ error: "অননুমোদিত অ্যাক্সেস।" }, { status: 403 });
    }

    const { year: currentYear, month: currentMonth } = dhakaCalendar(new Date());
    const params = new URL(request.url).searchParams;
    const period = params.get("period") ?? "monthly";
    const year = Number(params.get("year") ?? currentYear);
    const month = Number(params.get("month") ?? currentMonth);
    if ((period !== "monthly" && period !== "yearly") || !Number.isInteger(year) || year < 1000 || year > 9999
      || !Number.isInteger(month) || month < 1 || month > 12) {
      return NextResponse.json({ error: "সঠিক বছর ও মাস বেছে নিন।" }, { status: 400 });
    }

    return NextResponse.json(await getProfitReport(period, year, month, currentYear),
      { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Profit analytics error:", error);
    return NextResponse.json({ error: "লভ্যাংশের পরিসংখ্যান লোড করা যায়নি।" }, { status: 500 });
  }
}
