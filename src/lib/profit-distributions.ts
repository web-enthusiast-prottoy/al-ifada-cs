import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parseProfitPoisha, poishaToBdt, profitPeriod, splitProfitPoisha,
  type ProfitProposalDetail, type ProfitProposalSummary,
} from "@/lib/profit-report";

const pageSize = 25;
const proposalSelection = {
  id: true, period: true, cycleName: true, grossProfit: true, status: true, revision: true,
  proposedById: true, proposedAt: true, proposedBy: { select: { fullName: true } }, decisionNote: true,
} satisfies Prisma.ProfitDistributionProposalSelect;

type SelectedProposal = Prisma.ProfitDistributionProposalGetPayload<{ select: typeof proposalSelection }>;
interface ProfitSnapshot {
  version: 1;
  sourceReference: string;
  fundPoisha: string;
  memberPoisha: string;
  totalShares: number;
  allocations: { userId: string; memberNumber: string; shareCount: number; poisha: string }[];
}

export class ProfitDistributionError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function summarize(row: SelectedProposal, viewerId: string): ProfitProposalSummary {
  return {
    id: row.id, period: row.period, cycleName: row.cycleName, grossProfit: row.grossProfit.toFixed(2),
    status: row.status, revision: row.revision, mine: row.proposedById === viewerId,
    proposedByName: row.proposedBy.fullName, proposedAt: row.proposedAt.toISOString(), decisionNote: row.decisionNote,
  };
}

function proposalData(input: unknown, now: Date) {
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const period = typeof body.period === "string" ? body.period : "";
  const cycleName = typeof body.cycleName === "string" ? body.cycleName.trim() : "";
  const sourceReference = typeof body.sourceReference === "string" ? body.sourceReference.trim() : "";
  const grossPoisha = parseProfitPoisha(body.totalGrossProfit);
  const replaceRevision = body.replaceRevision;
  if (
    !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(period) || period >= profitPeriod(now) ||
    cycleName.length < 2 || cycleName.length > 120 || cycleName.includes("\0") ||
    sourceReference.length < 3 || sourceReference.length > 120 || sourceReference.includes("\0") ||
    grossPoisha === null ||
    (replaceRevision !== undefined && (typeof replaceRevision !== "number" || !Number.isInteger(replaceRevision) || replaceRevision < 0))
  ) {
    throw new ProfitDistributionError(400, "সম্পন্ন মাস, বণ্টনের শিরোনাম, হিসাবের রেফারেন্স ও সঠিক মুনাফার পরিমাণ দিন।");
  }
  return { period, cycleName, sourceReference, grossPoisha, replaceRevision };
}

function periodDates(period: string) {
  const [year, month] = period.split("-").map(Number);
  const dhakaOffset = 6 * 60 * 60 * 1000;
  return {
    start: new Date(Date.UTC(year, month - 1, 1) - dhakaOffset),
    end: new Date(Date.UTC(year, month, 1) - dhakaOffset),
  };
}

async function ensurePeriodUnposted(tx: Prisma.TransactionClient, period: string) {
  const { start, end } = periodDates(period);
  const posted = await tx.profitDistribution.findFirst({
    where: { OR: [{ period }, { period: null, cycleEndDate: { gte: start, lt: end } }] },
    select: { id: true },
  });
  if (posted) throw new ProfitDistributionError(409, "এই মাসে ইতিমধ্যে একটি বণ্টন নথিভুক্ত আছে। বণ্টনের ইতিহাস মিলিয়ে দেখুন।");
}

async function verifyAdmin(tx: Prisma.TransactionClient, actorId: string) {
  const admin = await tx.user.findUnique({ where: { id: actorId }, select: { role: true, status: true } });
  if (admin?.role !== "ADMIN" || admin.status !== "ACTIVE") {
    throw new ProfitDistributionError(403, "শুধু সক্রিয় অ্যাডমিন এই কাজ করতে পারবেন।");
  }
}

function eligibleMembers(tx: Prisma.TransactionClient) {
  return tx.user.findMany({
    where: { role: "MEMBER", fundType: "INVESTMENT", status: "ACTIVE", activeShares: { gt: 0 } },
    select: { id: true, memberId: true, activeShares: true },
  });
}

function allocateProfit(
  gross: bigint, sourceReference: string,
  members: { id: string; memberId: string; activeShares: number }[],
): ProfitSnapshot {
  const { fund, member } = splitProfitPoisha(gross);
  const totalShares = members.reduce((sum, user) => sum + user.activeShares, 0);
  if (totalShares < 1) throw new ProfitDistributionError(422, "কোনো সক্রিয় বিনিয়োগ শেয়ার পাওয়া যায়নি।");
  if (totalShares > 2_147_483_647) throw new ProfitDistributionError(422, "শেয়ারের মোট সংখ্যা সমর্থিত সীমা ছাড়িয়েছে।");

  const shares = BigInt(totalShares);
  let remaining = member;
  const ranked = members.map(({ id, memberId, activeShares }) => {
    const proportion = member * BigInt(activeShares);
    const poisha = proportion / shares;
    remaining -= poisha;
    return { userId: id, memberNumber: memberId, shareCount: activeShares, poisha, remainder: proportion % shares };
  }).sort((a, b) => {
    if (a.remainder !== b.remainder) return a.remainder > b.remainder ? -1 : 1;
    return a.memberNumber < b.memberNumber ? -1 : a.memberNumber > b.memberNumber ? 1 : 0;
  });
  // Allocate leftover poisha to the largest fractional remainders, then by member number.
  const allocations = ranked.map(({ userId, memberNumber, shareCount, poisha }, index) => ({
    userId, memberNumber, shareCount, poisha: (poisha + (BigInt(index) < remaining ? 1n : 0n)).toString(),
  }));
  return { version: 1, sourceReference, fundPoisha: fund.toString(), memberPoisha: member.toString(), totalShares, allocations };
}

function readSnapshot(json: Prisma.JsonValue): ProfitSnapshot {
  const value = json as unknown as ProfitSnapshot | null;
  if (!value || value.version !== 1 || !Array.isArray(value.allocations)) throw new Error("Invalid profit proposal snapshot");
  return value;
}

async function profitTransaction<T>(run: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(run, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 15_000 });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2025", "P2034"].includes(error.code))) throw error;
      if (attempt === 3) {
        throw new ProfitDistributionError(409, "রেকর্ড অন্য একটি অনুরোধে পরিবর্তিত হয়েছে। তালিকা হালনাগাদ করে আবার চেষ্টা করুন।");
      }
      await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
    }
  }
}

export function createProfitProposal(input: unknown, actorId: string) {
  const data = proposalData(input, new Date());
  return profitTransaction(async (tx) => {
    await verifyAdmin(tx, actorId);
    const existing = await tx.profitDistributionProposal.findUnique({
      where: { period: data.period }, select: { ...proposalSelection, snapshot: true },
    });
    const grossProfit = poishaToBdt(data.grossPoisha);
    const replace = existing?.status === "REJECTED" && existing.revision === data.replaceRevision;
    if (existing && !replace) {
      const matching = existing.proposedById === actorId && existing.cycleName === data.cycleName
        && existing.grossProfit.equals(grossProfit) && readSnapshot(existing.snapshot).sourceReference === data.sourceReference;
      if (matching) return { proposal: summarize(existing, actorId), created: false };
      throw new ProfitDistributionError(409, "এই মাসের প্রস্তাব আগে থেকেই আছে। তালিকা হালনাগাদ করুন।");
    }
    if (!existing && data.replaceRevision !== undefined) {
      throw new ProfitDistributionError(409, "ফেরত দেওয়া প্রস্তাব পাওয়া যায়নি। তালিকা হালনাগাদ করুন।");
    }

    await ensurePeriodUnposted(tx, data.period);
    const snapshot = allocateProfit(data.grossPoisha, data.sourceReference, await eligibleMembers(tx));
    const fields = { cycleName: data.cycleName, grossProfit, snapshot: { ...snapshot }, proposedById: actorId };
    const proposal = existing
      ? await tx.profitDistributionProposal.update({
        where: { id: existing.id, revision: existing.revision },
        data: {
          ...fields, revision: { increment: 1 }, status: "PENDING", proposedAt: new Date(),
          decisionNote: null, decidedAt: null, decidedById: null,
        },
        select: proposalSelection,
      })
      : await tx.profitDistributionProposal.create({ data: { ...fields, period: data.period }, select: proposalSelection });

    await tx.auditEvent.create({
      data: {
        actorId, action: existing ? "PROFIT_PROPOSAL_RESUBMITTED" : "PROFIT_PROPOSED",
        targetType: "PROFIT_PROPOSAL", targetId: proposal.id,
        details: {
          period: data.period, revision: proposal.revision, cycleName: data.cycleName,
          grossProfit, sourceReference: data.sourceReference, totalShares: snapshot.totalShares,
          allocationCount: snapshot.allocations.length, fundPoisha: snapshot.fundPoisha, memberPoisha: snapshot.memberPoisha,
        },
      },
    });
    return { proposal: summarize(proposal, actorId), created: true };
  });
}

export async function listProfitProposals(viewerId: string, page: number) {
  const rows = await prisma.profitDistributionProposal.findMany({
    orderBy: [{ status: "asc" }, { proposedAt: "desc" }, { id: "desc" }],
    select: proposalSelection, skip: (page - 1) * pageSize, take: pageSize + 1,
  });
  return { proposals: rows.slice(0, pageSize).map((row) => summarize(row, viewerId)), hasMore: rows.length > pageSize };
}

export async function getProfitProposal(id: string, viewerId: string, page: number): Promise<ProfitProposalDetail> {
  const row = await prisma.profitDistributionProposal.findUnique({ where: { id }, select: { ...proposalSelection, snapshot: true } });
  if (!row) throw new ProfitDistributionError(404, "বণ্টনের প্রস্তাব পাওয়া যায়নি।");
  const snapshot = readSnapshot(row.snapshot);
  const offset = (page - 1) * pageSize;
  return {
    ...summarize(row, viewerId), sourceReference: snapshot.sourceReference,
    fundAmount: poishaToBdt(BigInt(snapshot.fundPoisha)), memberAmount: poishaToBdt(BigInt(snapshot.memberPoisha)),
    eligibleShares: snapshot.totalShares, allocationCount: snapshot.allocations.length,
    allocations: snapshot.allocations.slice(offset, offset + pageSize).map((entry) => ({
      memberNumber: entry.memberNumber, shareCount: entry.shareCount, amount: poishaToBdt(BigInt(entry.poisha)),
    })),
    hasMore: snapshot.allocations.length > offset + pageSize,
  };
}

async function postDistribution(tx: Prisma.TransactionClient, proposal: {
  period: string; cycleName: string; grossProfit: Prisma.Decimal; snapshot: Prisma.JsonValue;
}, actorId: string, postedAt: Date) {
  await ensurePeriodUnposted(tx, proposal.period);
  const snapshot = readSnapshot(proposal.snapshot);
  const members = await eligibleMembers(tx);
  const recordedShares = new Map(snapshot.allocations.map(({ userId, shareCount }) => [userId, shareCount]));
  if (recordedShares.size !== members.length || members.some(({ id, activeShares }) => recordedShares.get(id) !== activeShares)) {
    throw new ProfitDistributionError(409, "সক্রিয় বিনিয়োগ শেয়ারের হিসাব বদলেছে। নতুন হিসাব নিতে প্রস্তাবটি ফেরত দিন।");
  }
  const gross = parseProfitPoisha(proposal.grossProfit.toFixed(2));
  if (gross === null) throw new Error("Invalid gross amount on profit proposal");
  const expected = splitProfitPoisha(gross);
  const allocated = snapshot.allocations.reduce((sum, credit) => sum + BigInt(credit.poisha), 0n);
  const shares = snapshot.allocations.reduce((sum, credit) => sum + credit.shareCount, 0);
  if (expected.fund !== BigInt(snapshot.fundPoisha) || expected.member !== BigInt(snapshot.memberPoisha)
    || allocated !== expected.member || shares !== snapshot.totalShares || shares < 1) {
    throw new Error("Profit proposal amounts do not balance");
  }
  const memberPool = poishaToBdt(expected.member);
  const distribution = await tx.profitDistribution.create({
    data: {
      period: proposal.period, cycleName: proposal.cycleName, cycleEndDate: new Date(periodDates(proposal.period).end.getTime() - 1),
      totalGrossProfit: proposal.grossProfit, devFundCut40: poishaToBdt(expected.fund), distributablePool60: memberPool,
      totalEligibleShares: shares, profitPerShare: new Prisma.Decimal(memberPool).div(shares).toDecimalPlaces(10),
      payoutTreatment: "PAYABLE_ON_RECONCILIATION", executedById: actorId, executedAt: postedAt,
    }, select: { id: true },
  });
  await tx.memberProfitCredit.createMany({
    data: snapshot.allocations.filter((credit) => credit.poisha !== "0").map((credit) => ({
      distributionId: distribution.id, memberId: credit.userId, shareCount: credit.shareCount,
      profitAmount: poishaToBdt(BigInt(credit.poisha)), creditedAt: postedAt,
    })),
  });
  return distribution.id;
}

export function decideProfitProposal(input: unknown, actorId: string) {
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const { id, revision, action } = body;
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (
    typeof id !== "string" || !id || id.length > 64 ||
    typeof revision !== "number" || !Number.isInteger(revision) || revision < 0 ||
    (action !== "approve" && action !== "reject") ||
    (action === "reject" && (!note || note.length > 500 || note.includes("\0")))
  ) throw new ProfitDistributionError(400, "বণ্টনের প্রস্তাব, সিদ্ধান্ত ও প্রযোজ্য কারণ সঠিকভাবে দিন।");

  return profitTransaction(async (tx) => {
    await verifyAdmin(tx, actorId);
    const proposal = await tx.profitDistributionProposal.findUnique({ where: { id } });
    if (!proposal) throw new ProfitDistributionError(404, "বণ্টনের প্রস্তাব পাওয়া যায়নি।");
    if (revision !== proposal.revision) {
      throw new ProfitDistributionError(409, "বণ্টনের প্রস্তাব বদলেছে। হালনাগাদ তথ্য পর্যালোচনা করুন।");
    }
    if (action === "approve" && proposal.proposedById === actorId) {
      throw new ProfitDistributionError(403, "দ্বিতীয় একজন সক্রিয় অ্যাডমিনের অনুমোদন প্রয়োজন।");
    }
    const status = action === "approve" ? "POSTED" : "REJECTED";
    if (proposal.status !== "PENDING") {
      if (proposal.status === status && (status === "POSTED" || proposal.decisionNote === note)) {
        return { status, distributionId: proposal.distributionId };
      }
      throw new ProfitDistributionError(409, "প্রস্তাবটির সিদ্ধান্ত ইতিমধ্যে নেওয়া হয়েছে।");
    }

    const decidedAt = new Date();
    const distributionId = action === "approve" ? await postDistribution(tx, proposal, actorId, decidedAt) : null;
    const decisionNote = action === "reject" ? note : null;
    await tx.profitDistributionProposal.update({
      where: { id, revision, status: "PENDING" }, data: { status, distributionId, decidedAt, decidedById: actorId, decisionNote },
    });
    await tx.auditEvent.create({
      data: {
        actorId, action: action === "approve" ? "PROFIT_POSTED" : "PROFIT_PROPOSAL_RETURNED",
        targetType: "PROFIT_PROPOSAL", targetId: id,
        details: { period: proposal.period, revision, distributionId, proposedById: proposal.proposedById, note: decisionNote },
      },
    });
    return { status, distributionId };
  });
}
