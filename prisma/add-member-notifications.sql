BEGIN;

ALTER TABLE "QardApplication"
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "decidedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "decisionReason" TEXT;

CREATE TABLE IF NOT EXISTS "MemberNotice" (
  "id" TEXT PRIMARY KEY,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "MemberNotificationRead" (
  "memberId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "notificationId" TEXT NOT NULL,
  CONSTRAINT "MemberNotificationRead_pkey" PRIMARY KEY ("memberId", "notificationId")
);

CREATE INDEX IF NOT EXISTS "MemberNotice_publishedAt_idx" ON "MemberNotice"("publishedAt");
CREATE INDEX IF NOT EXISTS "Payment_memberId_submittedAt_idx" ON "Payment"("memberId", "submittedAt");
CREATE INDEX IF NOT EXISTS "MemberProfitCredit_memberId_creditedAt_idx" ON "MemberProfitCredit"("memberId", "creditedAt");
CREATE INDEX IF NOT EXISTS "QardApplication_applicantId_submittedAt_idx" ON "QardApplication"("applicantId", "submittedAt");

COMMIT;
