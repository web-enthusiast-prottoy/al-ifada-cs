BEGIN;

CREATE TABLE IF NOT EXISTS "WithdrawalRequest" (
  "id" TEXT PRIMARY KEY,
  "memberId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "submissionId" TEXT NOT NULL,
  "amountPoisha" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "reviewNote" TEXT,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3)
);

CREATE UNIQUE INDEX IF NOT EXISTS "WithdrawalRequest_memberId_submissionId_key"
  ON "WithdrawalRequest"("memberId", "submissionId");
CREATE INDEX IF NOT EXISTS "WithdrawalRequest_memberId_submittedAt_idx"
  ON "WithdrawalRequest"("memberId", "submittedAt");
CREATE INDEX IF NOT EXISTS "WithdrawalRequest_status_submittedAt_idx"
  ON "WithdrawalRequest"("status", "submittedAt");

COMMIT;
