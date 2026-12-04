export type FundType = "SAVINGS" | "INVESTMENT";
export type PaymentStatus = "PENDING" | "VERIFIED" | "REJECTED" | "REVERSED";
export type MonthStatus = "PAID" | "PARTIAL" | "PENDING" | "REJECTED" | "DUE";

export interface MemberProfile {
  id: string;
  memberId: string;
  fullName: string;
  dateOfBirth: string | null;
  phone: string;
  email: string | null;
  role: string;
  fundType: FundType;
  activeShares: number;
  monthlyCommitment: number;
  passbookNumber: string | null;
  passbookFeePaid?: boolean;
  joinedDate: string;
  status: string;
}

export interface QardEligibilityStatus {
  isEligible: boolean;
  monthsActive: number;
  monthsRequired: number;
  maxBorrowingLimit: number;
}

export interface DashboardMetrics {
  totalAccumulatedSavings: number;
  activeShares: number;
  monthlyCommitment: number;
  currentMonthStatus: MonthStatus;
  currentMonthPayment: {
    id: string;
    submittedAt: string;
    rejectionReason: string | null;
    amount: number;
    paymentMethod: string;
    transactionId: string | null;
  } | null;
  currentYearMonth: string;
  currentMonthPaidAmount: number;
  currentMonthPendingAmount: number;
  currentMonthDueAmount: number;
  totalProfitEarned: number;
  returnOnSpentPercent: string;
  qardStatus: QardEligibilityStatus;
}

export interface DashboardResponse {
  success: boolean;
  member: MemberProfile;
  access?: string;
  metrics?: DashboardMetrics;
}

export interface PassbookEntryItem {
  id: string;
  entryDate: string;
  createdAt?: string;
  particulars: string;
  depositAmount: number;
  withdrawalAmount: number;
  runningBalance: number;
  signatureHash: string;
  payment?: {
    paymentMethod: string;
    transactionId: string | null;
    installmentMonth: string;
  } | null;
}

export interface PassbookResponse {
  success: boolean;
  passbookNumber: string | null;
  member: {
    name: string;
    memberId: string;
    shares: number;
    fundType: FundType;
  };
  entries: PassbookEntryItem[];
}

export interface PaymentItem {
  id: string;
  installmentMonth: string;
  amount: number;
  paymentType: string;
  paymentMethod: string;
  transactionId: string | null;
  senderAccount: string | null;
  slipImageUrl: string | null;
  submittedAt: string;
  status: PaymentStatus;
  verifiedAt: string | null;
  rejectionReason: string | null;
  reversalReason?: string | null;
}

export interface ReceivingAccountField {
  label: string;
  value: string;
}

export interface PaymentsResponse {
  success: boolean;
  payments: PaymentItem[];
  receivingAccounts: Record<string, ReceivingAccountField[]>;
  receivingAccountRevision?: number;
  installmentWindow: {
    startDay: number;
    endDay: number;
  };
}

export interface ProfitCreditItem {
  id: string;
  shareCount: number;
  profitAmount: number;
  creditedAt: string;
  distribution: {
    id: string;
    cycleName: string;
    cycleEndDate: string;
    period?: string | null;
    payoutTreatment?: string | null;
    profitPerShare: number;
    distributablePool60: number;
  };
}

export interface ReturnsResponse {
  success: boolean;
  fundType: FundType;
  activeShares: number;
  currentCapital: number;
  totalProfitEarned: number;
  returnOnSpent: string;
  history: ProfitCreditItem[];
}

export interface QardOptions {
  open: boolean;
  repaymentMonths: number[];
  reasons: string[];
  officeDocuments: string[];
}

export interface QardApplicationItem {
  id: string;
  amountPoisha: number;
  submittedAt: string;
  status?: string;
  decisionReason?: string | null;
}

export interface QardResponse {
  options: QardOptions;
  latestApplication: QardApplicationItem | null;
}
