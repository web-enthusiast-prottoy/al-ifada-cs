BEGIN;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "dateOfBirth" TEXT,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "address" TEXT,
    "passwordHash" TEXT NOT NULL,
    "sessionVersion" INTEGER NOT NULL DEFAULT 0,
    "gender" TEXT NOT NULL DEFAULT 'male',
    "proxyMemberId" TEXT,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "fundType" TEXT NOT NULL DEFAULT 'INVESTMENT',
    "activeShares" INTEGER NOT NULL DEFAULT 1,
    "monthlyCommitment" DOUBLE PRECISION NOT NULL DEFAULT 1000,
    "passbookNumber" TEXT,
    "passbookFeePaid" BOOLEAN NOT NULL DEFAULT false,
    "joinedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "installmentMonth" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paymentType" TEXT NOT NULL DEFAULT 'MONTHLY_INSTALLMENT',
    "paymentMethod" TEXT NOT NULL,
    "transactionId" TEXT,
    "senderAccount" TEXT,
    "slipImageUrl" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PassbookEntry" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "paymentId" TEXT,
    "entryDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "particulars" TEXT NOT NULL,
    "depositAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "withdrawalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "runningBalance" DOUBLE PRECISION NOT NULL,
    "signatureHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PassbookEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessInvestment" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "description" TEXT,
    "capitalInvested" DOUBLE PRECISION NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "expectedMaturity" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "realizedRevenue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "realizedProfit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BusinessInvestment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfitDistribution" (
    "id" TEXT NOT NULL,
    "cycleName" TEXT NOT NULL,
    "cycleEndDate" TIMESTAMP(3) NOT NULL,
    "totalGrossProfit" DOUBLE PRECISION NOT NULL,
    "devFundCut40" DOUBLE PRECISION NOT NULL,
    "distributablePool60" DOUBLE PRECISION NOT NULL,
    "totalEligibleShares" INTEGER NOT NULL,
    "profitPerShare" DOUBLE PRECISION NOT NULL,
    "executedById" TEXT NOT NULL,
    "executedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfitDistribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MemberProfitCredit" (
    "id" TEXT NOT NULL,
    "distributionId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "shareCount" INTEGER NOT NULL,
    "profitAmount" DOUBLE PRECISION NOT NULL,
    "creditedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MemberProfitCredit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QardApplication" (
    "id" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "amountPoisha" INTEGER NOT NULL,
    "repaymentMonths" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "guarantorName" TEXT NOT NULL,
    "guarantorPhone" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "decidedAt" TIMESTAMP(3),
    "decisionReason" TEXT,

    CONSTRAINT "QardApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortalSettings" (
    "id" INTEGER NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "bkashNumber" TEXT NOT NULL,
    "nagadNumber" TEXT NOT NULL,
    "rocketNumber" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "bankAccountName" TEXT NOT NULL,
    "bankAccountNumber" TEXT NOT NULL,
    "bankBranch" TEXT NOT NULL,
    "bankRoutingNumber" TEXT NOT NULL,
    "installmentStartDay" INTEGER NOT NULL,
    "installmentEndDay" INTEGER NOT NULL,
    "qardOpen" BOOLEAN NOT NULL,
    "qardRepaymentMonths" TEXT NOT NULL,
    "qardReasons" TEXT NOT NULL,
    "qardOfficeDocuments" TEXT NOT NULL,

    CONSTRAINT "PortalSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MemberNotice" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MemberNotice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MemberNotificationRead" (
    "memberId" TEXT NOT NULL,
    "notificationId" TEXT NOT NULL,

    CONSTRAINT "MemberNotificationRead_pkey" PRIMARY KEY ("memberId","notificationId")
);

-- CreateTable
CREATE TABLE "WithdrawalRequest" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "amountPoisha" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "WithdrawalRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_memberId_key" ON "User"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "User_passbookNumber_key" ON "User"("passbookNumber");

-- CreateIndex
CREATE INDEX "Payment_memberId_submittedAt_idx" ON "Payment"("memberId", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_memberId_paymentMethod_transactionId_key" ON "Payment"("memberId", "paymentMethod", "transactionId");

-- CreateIndex
CREATE UNIQUE INDEX "PassbookEntry_paymentId_key" ON "PassbookEntry"("paymentId");

-- CreateIndex
CREATE INDEX "MemberProfitCredit_memberId_creditedAt_idx" ON "MemberProfitCredit"("memberId", "creditedAt");

-- CreateIndex
CREATE INDEX "QardApplication_submittedAt_idx" ON "QardApplication"("submittedAt");

-- CreateIndex
CREATE INDEX "QardApplication_applicantId_submittedAt_idx" ON "QardApplication"("applicantId", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "QardApplication_applicantId_submissionId_key" ON "QardApplication"("applicantId", "submissionId");

-- CreateIndex
CREATE INDEX "MemberNotice_publishedAt_idx" ON "MemberNotice"("publishedAt");

-- CreateIndex
CREATE INDEX "WithdrawalRequest_memberId_submittedAt_idx" ON "WithdrawalRequest"("memberId", "submittedAt");

-- CreateIndex
CREATE INDEX "WithdrawalRequest_status_submittedAt_idx" ON "WithdrawalRequest"("status", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WithdrawalRequest_memberId_submissionId_key" ON "WithdrawalRequest"("memberId", "submissionId");

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PassbookEntry" ADD CONSTRAINT "PassbookEntry_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PassbookEntry" ADD CONSTRAINT "PassbookEntry_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfitDistribution" ADD CONSTRAINT "ProfitDistribution_executedById_fkey" FOREIGN KEY ("executedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberProfitCredit" ADD CONSTRAINT "MemberProfitCredit_distributionId_fkey" FOREIGN KEY ("distributionId") REFERENCES "ProfitDistribution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberProfitCredit" ADD CONSTRAINT "MemberProfitCredit_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QardApplication" ADD CONSTRAINT "QardApplication_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberNotificationRead" ADD CONSTRAINT "MemberNotificationRead_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WithdrawalRequest" ADD CONSTRAINT "WithdrawalRequest_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
