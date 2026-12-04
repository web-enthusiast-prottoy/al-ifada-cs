import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { getMemberMetrics, getMemberPassbook, getMemberProfitHistory } from "@/lib/member-dashboard";
import { getMemberPayments } from "@/lib/member-payments";
import { getMemberQard } from "@/lib/member-qard";
import { MemberDashboard, type PaymentStatus } from "./member-dashboard";
import { getMemberView } from "./member-view";

async function initialRead<T>(request: Promise<T>) {
  try {
    return await request;
  } catch (error) {
    console.error("Member portal initial read failed:", error);
    return undefined;
  }
}

export default async function MemberPage({ searchParams }: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([getAuthenticatedUser(), searchParams]);
  if (!user) redirect("/login");
  if (user.role !== "MEMBER") redirect("/admin");

  const view = getMemberView(Array.isArray(params.view) ? params.view[0] : params.view);
  const active = user.status === "ACTIVE" || user.status === "PENDING";
  const investment = user.fundType === "INVESTMENT";
  const forPayments = active && view === "payments";
  const forPassbook = active && view === "passbook";
  const forProfitPreview = active && investment && view === "overview";
  const forProfitFull = forPayments || (active && investment && view === "returns");
  const forQard = user.status === "ACTIVE" && view === "qard" && user.fundType === "SAVINGS";

  const [metrics, credits, ledger, payments, qard] = await Promise.all([
    active && view !== "profile" ? getMemberMetrics(user) : undefined,
    forProfitPreview || forProfitFull ? initialRead(getMemberProfitHistory(user.id, forProfitPreview ? 4 : undefined)) : undefined,
    forPayments || forPassbook ? initialRead(getMemberPassbook(user.id, forPayments)) : undefined,
    forPayments ? initialRead(getMemberPayments(user)) : undefined,
    forQard ? initialRead(getMemberQard(user.id)) : undefined,
  ]);

  const profitHistory = credits && { history: credits.map((row) => ({ ...row, creditedAt: row.creditedAt.toISOString() })) };
  const ledgerHistory = ledger && { entries: ledger.map(({ id, entryDate, particulars, depositAmount, withdrawalAmount, runningBalance, reversalPaymentId }) => ({
    id, entryDate: entryDate.toISOString(), particulars, depositAmount, withdrawalAmount, runningBalance, reversalPaymentId,
  })) };

  return (
    <MemberDashboard
      initialView={view}
      initialMetrics={metrics}
      initialProfitPreview={forProfitPreview ? profitHistory : undefined}
      initialProfitHistory={forProfitFull ? profitHistory : undefined}
      initialPassbook={forPassbook ? ledgerHistory : undefined}
      initialWithdrawals={forPayments ? ledgerHistory : undefined}
      initialPayments={payments && {
        receivingAccounts: payments.receivingAccounts,
        receivingAccountRevision: payments.receivingAccountRevision,
        installmentWindow: payments.installmentWindow,
        payments: payments.payments.map(({ id, installmentMonth, amount, paymentMethod, transactionId, paymentType, status, submittedAt, rejectionReason, reversalReason }) => ({
          id, installmentMonth, amount, paymentMethod, transactionId, paymentType,
          status: status as PaymentStatus, submittedAt: submittedAt.toISOString(), rejectionReason, reversalReason,
        })),
      }}
      initialQard={qard && {
        options: qard.options,
        latestApplication: qard.latestApplication && {
          ...qard.latestApplication, submittedAt: qard.latestApplication.submittedAt.toISOString(),
          decidedAt: qard.latestApplication.decidedAt?.toISOString() ?? null,
        },
      }}
      initialMember={{
        memberId: user.memberId,
        fullName: user.fullName,
        dateOfBirth: user.dateOfBirth,
        fundType: user.fundType,
        activeShares: user.activeShares,
        monthlyCommitment: Number(user.monthlyCommitment),
        passbookNumber: user.passbookNumber,
        joinedDate: user.joinedDate.toISOString(),
        status: user.status,
      }}
    />
  );
}
