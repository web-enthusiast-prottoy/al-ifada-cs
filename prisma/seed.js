const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding ACS database...");

  // Clear existing
  await prisma.memberProfitCredit.deleteMany();
  await prisma.profitDistribution.deleteMany();
  await prisma.passbookEntry.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.businessInvestment.deleteMany();
  await prisma.user.deleteMany();

  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const memberPasswordHash = await bcrypt.hash("member123", 10);

  // 1. Create Admin / Chairman
  const admin = await prisma.user.create({
    data: {
      memberId: "ACS-ADMIN-01",
      fullName: "মাওলানা মুহাম্মাদ তাওহীদুর রহমান",
      phone: "01700000000",
      email: "admin@acs.org",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      fundType: "INVESTMENT",
      activeShares: 5,
      monthlyCommitment: 5000,
      passbookNumber: "PB-ADMIN-01",
      passbookFeePaid: true,
      status: "ACTIVE",
    },
  });

  // 2. Create Demo Member 1: Investment Fund (3 Shares)
  const member1 = await prisma.user.create({
    data: {
      memberId: "ACS-2026-0001",
      fullName: "মুহাম্মাদ আব্দুল্লাহ",
      phone: "01811111111",
      email: "abdullah@example.com",
      passwordHash: memberPasswordHash,
      role: "MEMBER",
      fundType: "INVESTMENT",
      activeShares: 3,
      monthlyCommitment: 3000,
      passbookNumber: "PB-001",
      passbookFeePaid: true,
      joinedDate: new Date("2026-08-01"),
      status: "ACTIVE",
    },
  });

  // 3. Create Demo Member 2: Savings Fund (1 Share)
  const member2 = await prisma.user.create({
    data: {
      memberId: "ACS-2026-0002",
      fullName: "আব্দুর রহমান চৌধুরী",
      phone: "01922222222",
      email: "rahman@example.com",
      passwordHash: memberPasswordHash,
      role: "MEMBER",
      fundType: "SAVINGS",
      activeShares: 1,
      monthlyCommitment: 1000,
      passbookNumber: "PB-002",
      passbookFeePaid: true,
      joinedDate: new Date("2026-08-01"),
      status: "ACTIVE",
    },
  });

  // 4. Sample Payments & Passbook entries for Member 1 (Aug, Sep, Oct 2026)
  const p1 = await prisma.payment.create({
    data: {
      memberId: member1.id,
      installmentMonth: "2026-08",
      amount: 3000,
      paymentType: "MONTHLY_INSTALLMENT",
      paymentMethod: "BKASH",
      transactionId: "BKS8839201A",
      senderAccount: "01811111111",
      status: "VERIFIED",
      verifiedById: admin.id,
      verifiedAt: new Date("2026-08-05"),
      submittedAt: new Date("2026-08-04"),
    },
  });

  await prisma.passbookEntry.create({
    data: {
      memberId: member1.id,
      paymentId: p1.id,
      entryDate: new Date("2026-08-05"),
      particulars: "আগস্ট ২০২৬ কিস্তি জমা (৩ শেয়ার)",
      depositAmount: 3000,
      withdrawalAmount: 0,
      runningBalance: 3000,
      signatureHash: "SIG-ACS-2026-08-001",
    },
  });

  const p2 = await prisma.payment.create({
    data: {
      memberId: member1.id,
      installmentMonth: "2026-09",
      amount: 3000,
      paymentType: "MONTHLY_INSTALLMENT",
      paymentMethod: "BANK_TRANSFER",
      transactionId: "IBBL-TXN-90218",
      senderAccount: "2050118839001",
      status: "VERIFIED",
      verifiedById: admin.id,
      verifiedAt: new Date("2026-09-06"),
      submittedAt: new Date("2026-09-05"),
    },
  });

  await prisma.passbookEntry.create({
    data: {
      memberId: member1.id,
      paymentId: p2.id,
      entryDate: new Date("2026-09-06"),
      particulars: "সেপ্টেম্বর ২০২৬ কিস্তি জমা (৩ শেয়ার)",
      depositAmount: 3000,
      withdrawalAmount: 0,
      runningBalance: 6000,
      signatureHash: "SIG-ACS-2026-09-001",
    },
  });

  const p3 = await prisma.payment.create({
    data: {
      memberId: member1.id,
      installmentMonth: "2026-10",
      amount: 3000,
      paymentType: "MONTHLY_INSTALLMENT",
      paymentMethod: "NAGAD",
      transactionId: "NGD9920138C",
      senderAccount: "01811111111",
      status: "VERIFIED",
      verifiedById: admin.id,
      verifiedAt: new Date("2026-10-04"),
      submittedAt: new Date("2026-10-03"),
    },
  });

  await prisma.passbookEntry.create({
    data: {
      memberId: member1.id,
      paymentId: p3.id,
      entryDate: new Date("2026-10-04"),
      particulars: "অক্টোবর ২০২৬ কিস্তি জমা (৩ শেয়ার)",
      depositAmount: 3000,
      withdrawalAmount: 0,
      runningBalance: 9000,
      signatureHash: "SIG-ACS-2026-10-001",
    },
  });

  // 5. A pending payment for current month (November)
  await prisma.payment.create({
    data: {
      memberId: member1.id,
      installmentMonth: "2026-11",
      amount: 3000,
      paymentType: "MONTHLY_INSTALLMENT",
      paymentMethod: "BKASH",
      transactionId: "BKS1109920K",
      senderAccount: "01811111111",
      status: "PENDING",
      submittedAt: new Date("2026-11-04"),
    },
  });

  // 6. Halal Business Investments (Shariah Trade Deployments)
  await prisma.businessInvestment.create({
    data: {
      title: "মুরাবাহা হালাল খাদ্য ও ভোগ্যপণ্য ক্রয়-বিক্রয় #১০১",
      mode: "MURABAHA",
      description: "পাইকারি মূল্যে চাল ও ডাল ক্রয় করে সুপারশপ ও মুদি ব্যবসায়ীদের নিকট চুক্তিবদ্ধ লাভে বিক্রয়।",
      capitalInvested: 250000,
      startDate: new Date("2026-08-15"),
      expectedMaturity: new Date("2026-11-15"),
      status: "ACTIVE",
      realizedRevenue: 285000,
      realizedProfit: 35000,
    },
  });

  await prisma.businessInvestment.create({
    data: {
      title: "মুদারাবা কৃষি উৎপাদন ও পোল্ট্রি প্রকল্প #২০২",
      mode: "MUDARABA",
      description: "দক্ষ উদ্যোক্তার মাধ্যমে প্রাকৃতিক পদ্ধতিতে ব্রয়লার ও দেশি হাঁস-মুরগি পালন ও বিক্রয়।",
      capitalInvested: 180000,
      startDate: new Date("2026-09-01"),
      status: "ACTIVE",
      realizedRevenue: 204000,
      realizedProfit: 24000,
    },
  });

  // 7. Sample Quarter 3 Profit Distribution
  const totalGrossProfit = 50000;
  const devCut = totalGrossProfit * 0.4; // 20,000 (40%)
  const pool = totalGrossProfit * 0.6; // 30,000 (60%)
  const totalShares = 100;
  const profitPerShare = pool / totalShares; // 300 BDT per share

  const dist = await prisma.profitDistribution.create({
    data: {
      cycleName: "তৃতীয় প্রান্তিক (Q3) ২০২৬ ব্যবসায়িক লভ্যাংশ বণ্টন",
      cycleEndDate: new Date("2026-09-30"),
      totalGrossProfit: totalGrossProfit,
      devFundCut40: devCut,
      distributablePool60: pool,
      totalEligibleShares: totalShares,
      profitPerShare: profitPerShare,
      executedById: admin.id,
      executedAt: new Date("2026-10-01"),
    },
  });

  // Member 1 has 3 shares -> gets 3 * 300 = 900 BDT profit
  await prisma.memberProfitCredit.create({
    data: {
      distributionId: dist.id,
      memberId: member1.id,
      shareCount: 3,
      profitAmount: 900,
      creditedAt: new Date("2026-10-01"),
    },
  });

  console.log("Seeding complete!");
  console.log("Admin login: phone: 01700000000, pass: admin123");
  console.log("Member login: phone: 01811111111, pass: member123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
