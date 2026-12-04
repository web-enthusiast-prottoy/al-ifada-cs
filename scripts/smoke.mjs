import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { Prisma, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const url = new URL(process.env.DATABASE_URL ?? "about:blank");
if (process.env.ACS_SMOKE_TEST !== "1" || url.protocol !== "postgresql:" || url.hostname !== "127.0.0.1"
  || url.pathname !== "/acs_test" || process.env.DATABASE_URL_UNPOOLED !== process.env.DATABASE_URL) {
  throw new Error("Use a disposable local acs_test database with ACS_SMOKE_TEST=1.");
}

const db = new PrismaClient();
const password = "Fixture-" + randomUUID();
const loginPath = "/auth/login";
let app;
let port;

async function api(path, { token, body, method = body ? "POST" : "GET" } = {}) {
  const multipart = body instanceof FormData;
  const response = await fetch("http://127.0.0.1:" + port + "/api/v1" + path, {
    method,
    headers: { ...(body && !multipart && { "Content-Type": "application/json" }), ...(token && { Authorization: "Bearer " + token }) },
    body: multipart ? body : body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  return { status: response.status, data: await response.json() };
}

async function expect(path, status, options) {
  const response = await api(path, options);
  assert.equal(response.status, status, path + ": " + (response.data.error ?? response.status));
  return response.data;
}

function makeOtp(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...secret].map((digit) => alphabet.indexOf(digit).toString(2).padStart(5, "0")).join("");
  const bytes = Buffer.from(bits.match(/.{8}/g).map((byte) => Number.parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac("sha1", bytes).update(counter).digest();
  const offset = digest.at(-1) & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, "0");
}

function officeCode(purpose, memberId, issuerId) {
  const output = execFileSync(process.execPath, ["scripts/issue-auth-code.mjs", purpose, memberId, issuerId, "CI-OFFICE-CHECK"], { encoding: "utf8" });
  const code = output.match(/:\s*([A-Za-z0-9_-]{43})\s*$/)?.[1];
  assert.ok(code, "An office code was issued");
  return code;
}

async function enrolStaff(memberId, phone) {
  const staff = { phone, password };
  assert.equal((await expect(loginPath, 428, { body: staff })).code, "MFA_ENROLLMENT_REQUIRED");
  const enrollmentCode = officeCode("staff-enrollment", memberId, memberId);
  const setup = { ...staff, enrollmentCode };
  const challenge = await expect(loginPath, 428, { body: setup });
  assert.equal(challenge.code, "MFA_SETUP_CODE");
  return (await expect(loginPath, 200, { body: { ...setup, otp: makeOtp(challenge.secret) } })).token;
}

async function register(phone, fullName, fundType, activeShares) {
  const signup = await expect("/auth/register", 200, { body: { phone, password, fullName, gender: "male", fundType, activeShares } });
  assert.equal(signup.user.status, "PENDING");
  return { ...signup.user, token: signup.token };
}

async function activate(member, operator) {
  const applicant = await db.user.findUniqueOrThrow({ where: { id: member.id } });
  const baseline = { expectedRevision: null, expectedMemberRevision: applicant.updatedAt.toISOString() };
  const path = "/admin/members/" + member.id + "/verification";
  const opening = { ...baseline, status: "IN_REVIEW" };
  await expect(path, 403, { token: member.token, body: opening });
  await expect(path, 200, { token: operator, body: opening });
  const review = await db.memberVerification.findUniqueOrThrow({ where: { memberId: member.id } });
  const approval = { ...baseline, expectedRevision: review.updatedAt.toISOString(), status: "APPROVED" };
  await expect(path, 400, { token: operator, body: approval });
  await expect(path, 200, { token: operator, body: { ...approval, confirmed: true } });
  assert.equal((await expect("/member/dashboard", 200, { token: member.token })).member.status, "ACTIVE");
}

try {
  assert.equal(await db.user.count(), 0, "Use an empty migrated test database");
  const socket = createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  port = socket.address().port;
  await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()));
  app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, JWT_SECRET: randomBytes(32).toString("hex"), ACS_TOTP_KEY: randomBytes(32).toString("hex"), ACS_ASSISTED_VERIFICATION_ENABLED: "true" },
    stdio: "inherit",
  });
  for (let tries = 0; tries < 60; tries++) {
    const ready = await fetch("http://127.0.0.1:" + port + "/login", { signal: AbortSignal.timeout(2000) }).catch(() => null);
    if (ready?.ok) break;
    if (app.exitCode !== null || tries === 59) throw new Error("Local app failed to start");
    await delay(250);
  }

  const admin1 = { id: "CI-ADMIN-1", phone: "01700000001" };
  const admin2 = { id: "CI-ADMIN-2", phone: "01700000002" };
  const hash = await bcrypt.hash(password, 10);
  for (const staff of [admin1, admin2]) {
    await db.user.create({ data: { memberId: staff.id, phone: staff.phone, fullName: staff.id, role: "ADMIN", status: "ACTIVE", passwordHash: hash } });
  }
  const operator = await enrolStaff(admin1.id, admin1.phone);
  const checker = await enrolStaff(admin2.id, admin2.phone);
  const savings = await register("01700000003", "Fixture Savings", "SAVINGS", 1);
  const investorA = await register("01700000004", "Fixture Investor A", "INVESTMENT", 1);
  const investorB = await register("01700000005", "Fixture Investor B", "INVESTMENT", 2);
  await expect("/member/dashboard", 401);

  const month = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: "Asia/Dhaka" }).format(new Date());
  const statementDate = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const deposit = { installmentMonth: month, amount: 125.50, paymentMethod: "BKASH", transactionId: "CI-TRANSFER-1" };
  await expect("/member/payments", 403, { token: savings.token, body: deposit });
  for (const member of [savings, investorA, investorB]) await activate(member, operator);
  console.log("PASS assisted activation and staff MFA");

  const receivingAccount = "01700000006";
  const priorSettings = await db.portalSettings.findUnique({ where: { id: 1 } });
  const form = new FormData();
  for (const [field, value] of Object.entries({
    bkashNumber: receivingAccount, nagadNumber: "", rocketNumber: "", bankName: "", bankAccountName: "",
    bankAccountNumber: "", bankBranch: "", bankRoutingNumber: "", installmentStartDay: "1", installmentEndDay: "10",
    qardReasons: "", qardOfficeDocuments: "", qardRepaymentMonths: "", revision: String(priorSettings?.revision ?? 0),
  })) form.set(field, value);
  const savedSettings = await expect("/admin/settings", 200, { token: operator, method: "PATCH", body: form });
  assert.equal(savedSettings.receivingApprovalPending, true);
  const pending = await db.receivingAccountChange.findFirstOrThrow({ where: { status: "PENDING" } });
  assert.equal((await expect("/member/payments", 200, { token: savings.token })).receivingAccounts.BKASH, undefined);
  const settingsDecision = "/admin/settings/receiving-accounts/" + pending.id;
  const settingsApproval = { decision: "APPROVED" };
  await expect(settingsDecision, 403, { token: operator, body: settingsApproval });
  await expect(settingsDecision, 200, { token: checker, body: settingsApproval });
  const receiving = await expect("/member/payments", 200, { token: savings.token });
  assert.equal(receiving.receivingAccounts.BKASH[0].value, receivingAccount);
  assert.equal(receiving.receivingAccountRevision, pending.expectedRevision + 1);
  assert.equal(await db.auditEvent.count({ where: { targetId: pending.id, targetType: "RECEIVING_ACCOUNT_CHANGE" } }), 2);
  await expect("/member/payments", 409, {
    token: savings.token, body: { ...deposit, receivingAccountRevision: pending.expectedRevision },
  });
  console.log("PASS independent receiving-account approval and stale revision rejection");

  const submit = async (member) => (await expect("/member/payments", 201, {
    token: member.token, body: { ...deposit, receivingAccountRevision: receiving.receivingAccountRevision },
  })).payment;
  const payment = await submit(savings);
  const competing = await submit(investorA);
  const verify = (id) => "/admin/payments/" + id + "/verify";
  const evidence = { statementReference: deposit.transactionId, statementAmount: deposit.amount, statementDate, receivingAccount };
  await expect(verify(payment.id), 403, { token: savings.token, body: evidence });
  await expect(verify(payment.id), 200, { token: operator, body: evidence });
  await expect(verify(competing.id), 409, { token: checker, body: evidence });
  assert.equal(await db.passbookEntry.count({ where: { paymentId: payment.id } }), 1);
  assert.equal(await db.passbookEntry.count({ where: { paymentId: competing.id } }), 0);
  console.log("PASS statement matching and cross-member transfer uniqueness");

  const requestWithdrawal = async (body) => (await expect("/member/withdrawals", 200, { token: savings.token, body })).request;
  const firstBody = { amountPoisha: 9000, submissionId: randomUUID() };
  const first = await requestWithdrawal(firstBody);
  assert.equal((await requestWithdrawal(firstBody)).id, first.id);
  const second = await requestWithdrawal({ ...firstBody, submissionId: randomUUID() });
  const decide = (id) => "/admin/withdrawals/" + id + "/decision";
  const outcomes = await Promise.all([first, second].map(({id}) => api(decide(id), { token: operator, body: { decision: "APPROVE" } })));
  assert.deepEqual(outcomes.map(({ status }) => status).sort(), [200, 409]);
  const approved = [first, second][outcomes.findIndex(({ status }) => status === 200)];
  await expect("/admin/payments/" + payment.id + "/reverse", 409, { token: operator, body: { reason: "Fixture reserved funds" } });
  const settlement = { decision: "SETTLE", payoutReference: "CI-PAYOUT-1", payoutConfirmed: true };
  await expect(decide(approved.id), 200, { token: operator, body: settlement });
  await expect(decide(approved.id), 200, { token: operator, body: settlement });
  const debit = await db.passbookEntry.findUniqueOrThrow({ where: { withdrawalRequestId: approved.id } });
  assert.equal(debit.runningBalance.toFixed(2), "35.50");
  const paid = (await expect("/member/withdrawals", 200, { token: savings.token })).requests.find(({ id }) => id === approved.id);
  assert.equal(paid.receipt.payoutReference, settlement.payoutReference);
  assert.equal(paid.receipt.receiptId, "ACS-WD-" + approved.id.toUpperCase());
  assert.equal((await expect("/member/withdrawals", 200, { token: investorA.token })).requests.length, 0);
  const notifications = await expect("/member/notifications", 200, { token: savings.token });
  assert.ok(notifications.items.some(({ id }) => id === "withdrawal:settled:" + approved.id));
  console.log("PASS concurrent approvals, single settlement, member-only receipt and notification");

  const lastPeriod = new Date(month + "-01T12:00:00Z");
  lastPeriod.setUTCMonth(lastPeriod.getUTCMonth() - 1);
  const proposalBody = { period: lastPeriod.toISOString().slice(0, 7), cycleName: "Fixture completed month", totalGrossProfit: "100.01", sourceReference: "CI-PROFIT-1" };
  const proposals = "/admin/profits/proposals";
  const proposal = (await expect(proposals, 201, { token: operator, body: proposalBody })).proposal;
  assert.equal((await expect(proposals, 200, { token: operator, body: proposalBody })).proposal.id, proposal.id);
  const posting = { id: proposal.id, revision: proposal.revision, action: "approve" };
  const post = "/admin/profits/execute";
  await expect(post, 403, { token: operator, body: posting });
  const result = await expect(post, 200, { token: checker, body: posting });
  assert.equal((await expect(post, 200, { token: checker, body: posting })).distributionId, result.distributionId);
  const distribution = await db.profitDistribution.findUniqueOrThrow({ where: { id: result.distributionId }, include: { credits: true } });
  assert.equal(distribution.credits.length, 2);
  assert.equal(distribution.credits.reduce((sum, credit) => sum.plus(credit.profitAmount), new Prisma.Decimal(0)).toFixed(2), "60.01");
  assert.equal(distribution.devFundCut40.plus(distribution.distributablePool60).toFixed(2), "100.01");
  console.log("PASS independent profit approval, exact allocation and repeat posting");

  const reset = officeCode("password-reset", savings.memberId, admin1.id);
  const nextPassword = "Recovered-" + randomUUID();
  await expect("/auth/password-reset", 200, { body: { code: reset, password: nextPassword } });
  await expect("/auth/password-reset", 400, { body: { code: reset, password: nextPassword } });
  await expect("/member/dashboard", 401, { token: savings.token });
  const fresh = await expect(loginPath, 200, { body: { phone: savings.phone, password: nextPassword } });
  await expect("/auth/logout", 200, { token: fresh.token, method: "POST" });
  await expect("/member/dashboard", 401, { token: fresh.token });
  console.log("PASS one-time recovery and session revocation");
} finally {
  if (app && app.exitCode === null) {
    const exited = once(app, "exit");
    app.kill();
    await exited;
  }
  await db.$disconnect();
}
