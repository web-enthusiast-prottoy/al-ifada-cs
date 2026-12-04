BEGIN;

-- CreateTable
CREATE TABLE "MoneyMigrationSnapshot" (
    "tableName" TEXT NOT NULL,
    "recordId" TEXT NOT NULL,
    "amounts" JSONB NOT NULL,

    CONSTRAINT "MoneyMigrationSnapshot_pkey" PRIMARY KEY ("tableName","recordId")
);

-- Preserve original values for rows whose amounts will be rounded.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "User" WHERE "monthlyCommitment"::text IN ('Infinity', '-Infinity', 'NaN')) THEN
        RAISE EXCEPTION 'Resolve nonfinite monetary values in User before migrating.';
    END IF;
END $$;

INSERT INTO "MoneyMigrationSnapshot" ("tableName", "recordId", "amounts")
SELECT 'User', "id", jsonb_build_object('monthlyCommitment', "monthlyCommitment"::text)
FROM "User"
WHERE ROUND("monthlyCommitment"::numeric, 2) <> "monthlyCommitment"::numeric;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "Payment" WHERE "amount"::text IN ('Infinity', '-Infinity', 'NaN')) THEN
        RAISE EXCEPTION 'Resolve nonfinite monetary values in Payment before migrating.';
    END IF;
END $$;

INSERT INTO "MoneyMigrationSnapshot" ("tableName", "recordId", "amounts")
SELECT 'Payment', "id", jsonb_build_object('amount', "amount"::text)
FROM "Payment"
WHERE ROUND("amount"::numeric, 2) <> "amount"::numeric;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "PassbookEntry" WHERE "depositAmount"::text IN ('Infinity', '-Infinity', 'NaN')
     OR "withdrawalAmount"::text IN ('Infinity', '-Infinity', 'NaN')
     OR "runningBalance"::text IN ('Infinity', '-Infinity', 'NaN')) THEN
        RAISE EXCEPTION 'Resolve nonfinite monetary values in PassbookEntry before migrating.';
    END IF;
END $$;

INSERT INTO "MoneyMigrationSnapshot" ("tableName", "recordId", "amounts")
SELECT 'PassbookEntry', "id", jsonb_build_object('depositAmount', "depositAmount"::text, 'withdrawalAmount', "withdrawalAmount"::text, 'runningBalance', "runningBalance"::text)
FROM "PassbookEntry"
WHERE ROUND("depositAmount"::numeric, 2) <> "depositAmount"::numeric
   OR ROUND("withdrawalAmount"::numeric, 2) <> "withdrawalAmount"::numeric
   OR ROUND("runningBalance"::numeric, 2) <> "runningBalance"::numeric;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "BusinessInvestment" WHERE "capitalInvested"::text IN ('Infinity', '-Infinity', 'NaN')
     OR "realizedRevenue"::text IN ('Infinity', '-Infinity', 'NaN')
     OR "realizedProfit"::text IN ('Infinity', '-Infinity', 'NaN')) THEN
        RAISE EXCEPTION 'Resolve nonfinite monetary values in BusinessInvestment before migrating.';
    END IF;
END $$;

INSERT INTO "MoneyMigrationSnapshot" ("tableName", "recordId", "amounts")
SELECT 'BusinessInvestment', "id", jsonb_build_object('capitalInvested', "capitalInvested"::text, 'realizedRevenue', "realizedRevenue"::text, 'realizedProfit', "realizedProfit"::text)
FROM "BusinessInvestment"
WHERE ROUND("capitalInvested"::numeric, 2) <> "capitalInvested"::numeric
   OR ROUND("realizedRevenue"::numeric, 2) <> "realizedRevenue"::numeric
   OR ROUND("realizedProfit"::numeric, 2) <> "realizedProfit"::numeric;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "ProfitDistribution" WHERE "totalGrossProfit"::text IN ('Infinity', '-Infinity', 'NaN')
     OR "devFundCut40"::text IN ('Infinity', '-Infinity', 'NaN')
     OR "distributablePool60"::text IN ('Infinity', '-Infinity', 'NaN')
     OR "profitPerShare"::text IN ('Infinity', '-Infinity', 'NaN')) THEN
        RAISE EXCEPTION 'Resolve nonfinite monetary values in ProfitDistribution before migrating.';
    END IF;
END $$;

INSERT INTO "MoneyMigrationSnapshot" ("tableName", "recordId", "amounts")
SELECT 'ProfitDistribution', "id", jsonb_build_object('totalGrossProfit', "totalGrossProfit"::text, 'devFundCut40', "devFundCut40"::text, 'distributablePool60', "distributablePool60"::text, 'profitPerShare', "profitPerShare"::text)
FROM "ProfitDistribution"
WHERE ROUND("totalGrossProfit"::numeric, 2) <> "totalGrossProfit"::numeric
   OR ROUND("devFundCut40"::numeric, 2) <> "devFundCut40"::numeric
   OR ROUND("distributablePool60"::numeric, 2) <> "distributablePool60"::numeric
   OR ROUND("profitPerShare"::numeric, 10) <> "profitPerShare"::numeric;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "MemberProfitCredit" WHERE "profitAmount"::text IN ('Infinity', '-Infinity', 'NaN')) THEN
        RAISE EXCEPTION 'Resolve nonfinite monetary values in MemberProfitCredit before migrating.';
    END IF;
END $$;

INSERT INTO "MoneyMigrationSnapshot" ("tableName", "recordId", "amounts")
SELECT 'MemberProfitCredit', "id", jsonb_build_object('profitAmount', "profitAmount"::text)
FROM "MemberProfitCredit"
WHERE ROUND("profitAmount"::numeric, 2) <> "profitAmount"::numeric;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "totpLastCounter" BIGINT,
ADD COLUMN     "totpSecret" TEXT,
ALTER COLUMN "monthlyCommitment" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "receivingAccountScope" TEXT,
ADD COLUMN     "reconciledReference" TEXT,
ADD COLUMN     "referenceKey" TEXT,
ADD COLUMN     "reversalReason" TEXT,
ADD COLUMN     "reversedAt" TIMESTAMP(3),
ADD COLUMN     "statementDate" TEXT,
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,2);

-- AlterTable
ALTER TABLE "PassbookEntry" ADD COLUMN     "fundType" TEXT,
ADD COLUMN     "reversalPaymentId" TEXT,
ADD COLUMN     "withdrawalRequestId" TEXT,
ALTER COLUMN "depositAmount" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "withdrawalAmount" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "runningBalance" SET DATA TYPE DECIMAL(20,2);

-- AlterTable
ALTER TABLE "BusinessInvestment" ALTER COLUMN "capitalInvested" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "realizedRevenue" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "realizedProfit" SET DATA TYPE DECIMAL(20,2);

-- AlterTable
ALTER TABLE "ProfitDistribution" ADD COLUMN     "payoutTreatment" TEXT,
ADD COLUMN     "period" TEXT,
ALTER COLUMN "totalGrossProfit" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "devFundCut40" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "distributablePool60" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "profitPerShare" SET DATA TYPE DECIMAL(28,10);

-- AlterTable
ALTER TABLE "MemberProfitCredit" ALTER COLUMN "profitAmount" SET DATA TYPE DECIMAL(20,2);

-- AlterTable
ALTER TABLE "PortalSettings" ADD COLUMN     "receivingRevision" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "WithdrawalRequest" ADD COLUMN     "payoutReference" TEXT,
ADD COLUMN     "receiptMemberCode" TEXT,
ADD COLUMN     "receiptMemberName" TEXT,
ADD COLUMN     "receiptPassbookNumber" TEXT,
ADD COLUMN     "settledAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "MemberVerification" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "reasonCode" TEXT,
    "reviewedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MemberVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfitDistributionProposal" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "cycleName" TEXT NOT NULL,
    "grossProfit" DECIMAL(20,2) NOT NULL,
    "snapshot" JSONB NOT NULL,
    "proposedById" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "proposedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "distributionId" TEXT,
    "decisionNote" TEXT,
    "decidedAt" TIMESTAMP(3),
    "decidedById" TEXT,

    CONSTRAINT "ProfitDistributionProposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "staffVerified" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthActionToken" (
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuthActionToken_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateTable
CREATE TABLE "AuthThrottle" (
    "key" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuthThrottle_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "ReceivingAccountChange" (
    "id" TEXT NOT NULL,
    "expectedRevision" INTEGER NOT NULL,
    "proposedAccounts" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "requestedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "ReceivingAccountChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MemberVerification_memberId_key" ON "MemberVerification"("memberId");

-- CreateIndex
CREATE INDEX "MemberVerification_status_updatedAt_idx" ON "MemberVerification"("status", "updatedAt");

-- CreateIndex
CREATE INDEX "AuditEvent_targetType_targetId_createdAt_idx" ON "AuditEvent"("targetType", "targetId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditEvent_actorId_createdAt_idx" ON "AuditEvent"("actorId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProfitDistributionProposal_period_key" ON "ProfitDistributionProposal"("period");

-- CreateIndex
CREATE UNIQUE INDEX "ProfitDistributionProposal_distributionId_key" ON "ProfitDistributionProposal"("distributionId");

-- CreateIndex
CREATE INDEX "AuthSession_userId_idx" ON "AuthSession"("userId");

-- CreateIndex
CREATE INDEX "AuthSession_expiresAt_idx" ON "AuthSession"("expiresAt");

-- CreateIndex
CREATE INDEX "AuthActionToken_userId_purpose_idx" ON "AuthActionToken"("userId", "purpose");

-- CreateIndex
CREATE INDEX "AuthActionToken_expiresAt_idx" ON "AuthActionToken"("expiresAt");

-- CreateIndex
CREATE INDEX "AuthThrottle_expiresAt_idx" ON "AuthThrottle"("expiresAt");

-- CreateIndex
CREATE INDEX "ReceivingAccountChange_status_createdAt_idx" ON "ReceivingAccountChange"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Payment_status_submittedAt_idx" ON "Payment"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "Payment_paymentMethod_referenceKey_idx" ON "Payment"("paymentMethod", "referenceKey");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_paymentMethod_receivingAccountScope_reconciledRefer_key" ON "Payment"("paymentMethod", "receivingAccountScope", "reconciledReference");

-- CreateIndex
CREATE UNIQUE INDEX "PassbookEntry_reversalPaymentId_key" ON "PassbookEntry"("reversalPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "PassbookEntry_withdrawalRequestId_key" ON "PassbookEntry"("withdrawalRequestId");

-- CreateIndex
CREATE INDEX "PassbookEntry_memberId_entryDate_createdAt_id_idx" ON "PassbookEntry"("memberId", "entryDate" DESC, "createdAt" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "ProfitDistribution_period_key" ON "ProfitDistribution"("period");

-- CreateIndex
CREATE UNIQUE INDEX "WithdrawalRequest_payoutReference_key" ON "WithdrawalRequest"("payoutReference");

-- CreateIndex
CREATE INDEX "WithdrawalRequest_memberId_status_idx" ON "WithdrawalRequest"("memberId", "status");

-- AddForeignKey
ALTER TABLE "PassbookEntry" ADD CONSTRAINT "PassbookEntry_reversalPaymentId_fkey" FOREIGN KEY ("reversalPaymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PassbookEntry" ADD CONSTRAINT "PassbookEntry_withdrawalRequestId_fkey" FOREIGN KEY ("withdrawalRequestId") REFERENCES "WithdrawalRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberVerification" ADD CONSTRAINT "MemberVerification_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberVerification" ADD CONSTRAINT "MemberVerification_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfitDistributionProposal" ADD CONSTRAINT "ProfitDistributionProposal_proposedById_fkey" FOREIGN KEY ("proposedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfitDistributionProposal" ADD CONSTRAINT "ProfitDistributionProposal_distributionId_fkey" FOREIGN KEY ("distributionId") REFERENCES "ProfitDistribution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfitDistributionProposal" ADD CONSTRAINT "ProfitDistributionProposal_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthActionToken" ADD CONSTRAINT "AuthActionToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReceivingAccountChange" ADD CONSTRAINT "ReceivingAccountChange_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReceivingAccountChange" ADD CONSTRAINT "ReceivingAccountChange_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE "Payment"
SET "referenceKey" = NULLIF(upper(regexp_replace(
    translate(normalize("transactionId", NFKC), '০১২৩৪৫৬৭৮৯', '0123456789'),
    '[[:space:]]+', '', 'g'
)), '')
WHERE "transactionId" IS NOT NULL;

ALTER TABLE "PassbookEntry"
    ADD CONSTRAINT "PassbookEntry_single_source"
    CHECK (num_nonnulls("paymentId", "reversalPaymentId", "withdrawalRequestId") <= 1);
ALTER TABLE "Payment"
    ADD CONSTRAINT "Payment_reconciliation_evidence"
    CHECK ("reconciledReference" IS NULL OR ("receivingAccountScope" IS NOT NULL AND "statementDate" IS NOT NULL));

COMMIT;
