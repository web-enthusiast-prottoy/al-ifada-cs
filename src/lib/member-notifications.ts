import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type NotificationFilter = "all" | "notices" | "activity";

type NotificationKind = "notice" | "payment_submitted" | "payment_verified" | "payment_rejected"
  | "profit" | "qard_submitted" | "qard_approved" | "qard_rejected";

interface FeedRow {
  id: string;
  kind: NotificationKind;
  happenedAt: Date;
  title: string;
  body: string;
  amount: number | null;
  month: string | null;
  unread: boolean;
}

const pageSize = 30;
const taka = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const monthName = new Intl.DateTimeFormat("bn-BD", { month: "long", year: "numeric", timeZone: "Asia/Dhaka" });

function memberFeed(memberId: string) {
  return Prisma.sql`
    WITH decisions AS (
      SELECT id, status, "submittedAt", "verifiedAt", "updatedAt", "rejectionReason", "reversedAt", "reversalReason", amount, "installmentMonth"
      FROM "Payment" WHERE "memberId" = ${memberId}
    ), applications AS (
      SELECT id, status, "submittedAt", "decidedAt", "decisionReason", "amountPoisha"
      FROM "QardApplication" WHERE "applicantId" = ${memberId}
    ), withdrawals AS (
      SELECT id, status, "submittedAt", "reviewedAt", "settledAt", "reviewNote", "amountPoisha"
      FROM "WithdrawalRequest" WHERE "memberId" = ${memberId}
    ), feed AS (
      SELECT 'notice:' || id AS id, 'notice' AS kind, "publishedAt" AS "happenedAt",
        title, body, NULL::numeric AS amount, NULL::text AS month
      FROM "MemberNotice"
      UNION ALL
      SELECT 'payment:submitted:' || id, 'payment_submitted', "submittedAt",
        'কিস্তির তথ্য জমা হয়েছে', 'কিস্তির তথ্য পাওয়া গেছে।', amount, "installmentMonth"
      FROM decisions
      UNION ALL
      SELECT 'payment:decision:' || id,
        CASE WHEN status IN ('VERIFIED', 'REVERSED') THEN 'payment_verified' ELSE 'payment_rejected' END,
        COALESCE("verifiedAt", "updatedAt"),
        CASE WHEN status IN ('VERIFIED', 'REVERSED') THEN 'কিস্তি যাচাই সম্পন্ন' ELSE 'কিস্তি গ্রহণ করা হয়নি' END,
        COALESCE("rejectionReason", 'কিস্তি জমা হয়েছে।'), amount, "installmentMonth"
      FROM decisions WHERE status IN ('VERIFIED', 'REJECTED', 'REVERSED')
      UNION ALL
      SELECT 'payment:reversed:' || id, 'payment_rejected', "reversedAt",
        'কিস্তির জমা সংশোধন হয়েছে', COALESCE("reversalReason", 'পাসবইয়ে সংশোধনটি দেখুন।'), amount, "installmentMonth"
      FROM decisions WHERE status = 'REVERSED' AND "reversedAt" IS NOT NULL
      UNION ALL
      SELECT 'profit:' || c.id, 'profit', c."creditedAt", 'মুনাফা বরাদ্দ হয়েছে',
        CASE WHEN d."payoutTreatment" = 'PAYABLE_ON_RECONCILIATION' THEN 'হিসাব মিললে মুনাফা পরিশোধযোগ্য।' ELSE 'মুনাফার হিসাবে যোগ হয়েছে।' END,
        c."profitAmount", d.period
      FROM "MemberProfitCredit" c JOIN "ProfitDistribution" d ON d.id = c."distributionId"
      WHERE c."memberId" = ${memberId}
      UNION ALL
      SELECT 'qard:submitted:' || id, 'qard_submitted', "submittedAt",
        'কর্জ আবেদন জমা হয়েছে', 'আপনার আবেদনটি পাওয়া গেছে।', "amountPoisha" / 100.0, NULL
      FROM applications
      UNION ALL
      SELECT 'qard:decision:' || id,
        CASE WHEN status = 'APPROVED' THEN 'qard_approved' ELSE 'qard_rejected' END,
        "decidedAt",
        CASE WHEN status = 'APPROVED' THEN 'কর্জ আবেদন অনুমোদিত' ELSE 'কর্জ আবেদন অনুমোদিত হয়নি' END,
        COALESCE("decisionReason", 'আপনার কর্জ আবেদন অনুমোদিত হয়েছে।'),
        "amountPoisha" / 100.0, NULL
      FROM applications WHERE status IN ('APPROVED', 'REJECTED') AND "decidedAt" IS NOT NULL
      UNION ALL
      SELECT 'verification:' || a.id,
        CASE a.details->>'to' WHEN 'APPROVED' THEN 'qard_approved' WHEN 'IN_REVIEW' THEN 'qard_submitted' ELSE 'qard_rejected' END,
        a."createdAt",
        CASE a.details->>'to' WHEN 'APPROVED' THEN 'সদস্যপদ সক্রিয় হয়েছে' WHEN 'IN_REVIEW' THEN 'সদস্যপদ যাচাই চলছে'
          WHEN 'CHANGES_REQUIRED' THEN 'যাচাইয়ের জন্য তথ্য প্রয়োজন' ELSE 'সদস্যপদ অনুমোদিত হয়নি' END,
        'অবস্থা ও পরবর্তী পদক্ষেপ প্রোফাইলে দেখুন।', NULL, NULL
      FROM "MemberVerification" v
      JOIN "AuditEvent" a ON a."targetType" = 'MEMBER_VERIFICATION' AND a."targetId" = v.id
      WHERE v."memberId" = ${memberId} AND a.action IN ('MEMBER_ACTIVATED', 'MEMBER_VERIFICATION_UPDATED')
      UNION ALL
      SELECT 'withdrawal:submitted:' || id, 'payment_submitted', "submittedAt",
        'উত্তোলনের আবেদন জমা হয়েছে', 'অফিস আবেদনটি পর্যালোচনা করবে।', "amountPoisha" / 100.0, NULL
      FROM withdrawals
      UNION ALL
      SELECT 'withdrawal:decision:' || id,
        CASE WHEN status IN ('APPROVED', 'SETTLED') THEN 'qard_approved' ELSE 'qard_rejected' END, "reviewedAt",
        CASE WHEN status IN ('APPROVED', 'SETTLED') THEN 'উত্তোলন অনুমোদিত' ELSE 'উত্তোলন অনুমোদিত হয়নি' END,
        COALESCE("reviewNote", 'উত্তোলনের অবস্থা পাসবইয়ে দেখুন।'), "amountPoisha" / 100.0, NULL
      FROM withdrawals WHERE status IN ('APPROVED', 'REJECTED', 'SETTLED') AND "reviewedAt" IS NOT NULL
      UNION ALL
      SELECT 'withdrawal:settled:' || id, 'payment_verified', "settledAt",
        'উত্তোলন পরিশোধ সম্পন্ন', 'পাসবইয়ের উত্তোলন তালিকা থেকে রসিদ নিন।', "amountPoisha" / 100.0, NULL
      FROM withdrawals WHERE status = 'SETTLED' AND "settledAt" IS NOT NULL
    )`;
}

function readJoin(memberId: string) {
  return Prisma.sql`LEFT JOIN "MemberNotificationRead" r ON r."memberId" = ${memberId} AND r."notificationId" = f.id`;
}

export async function countUnread(memberId: string) {
  const [row] = await prisma.$queryRaw<{ count: number }[]>`
    ${memberFeed(memberId)}
    SELECT COUNT(*)::int AS count FROM feed f ${readJoin(memberId)} WHERE r."memberId" IS NULL
  `;
  return row.count;
}

export async function listNotifications(memberId: string, filter: NotificationFilter, before?: { date: Date; id: string }) {
  const category = filter === "notices" ? Prisma.sql`AND kind = 'notice'`
    : filter === "activity" ? Prisma.sql`AND kind <> 'notice'` : Prisma.empty;
  const cursor = before ? Prisma.sql`AND ("happenedAt", f.id) < ((${before.date.toISOString()}::timestamptz AT TIME ZONE 'UTC'), ${before.id})` : Prisma.empty;

  const rows = await prisma.$queryRaw<FeedRow[]>`
    ${memberFeed(memberId)}
    SELECT f.id, f.kind, f."happenedAt", f.title, f.body, f.amount::float8 AS amount, f.month,
      r."memberId" IS NULL AS unread
    FROM feed f ${readJoin(memberId)}
    WHERE TRUE ${category} ${cursor}
    ORDER BY "happenedAt" DESC, f.id DESC LIMIT ${pageSize + 1}
  `;

  const last = rows[pageSize - 1];
  return {
    next: rows.length > pageSize ? { date: last.happenedAt, id: last.id } : null,
    items: rows.slice(0, pageSize).map(({ amount, month, body, ...row }) => {
      const date = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? monthName.format(new Date(month + "-15")) : null;
      const value = amount === null ? null : `৳${taka.format(amount)}`;
      return {
        ...row,
        body: row.kind === "profit" ? `${value} ${body}` : body,
        detail: [date, row.kind === "profit" ? null : value].filter(Boolean).join(" · "),
      };
    }),
  };
}

export async function markNotificationsRead(memberId: string, target: { id: string } | { through: Date }) {
  const scope = "id" in target ? Prisma.sql`id = ${target.id}` : Prisma.sql`"happenedAt" <= (${target.through.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;
  await prisma.$executeRaw`
    ${memberFeed(memberId)}
    INSERT INTO "MemberNotificationRead" ("memberId", "notificationId")
    SELECT ${memberId}, id FROM feed WHERE ${scope}
    ON CONFLICT ("memberId", "notificationId") DO NOTHING
  `;
}
