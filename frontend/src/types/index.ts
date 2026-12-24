export type LoanStatus =
  | "NONE"
  | "REQUESTED"
  | "VERIFIED"
  | "APPROVED"
  | "DISBURSED"
  | "ACTIVE"
  | "OVERDUE"
  | "COMPLETED"
  | "DEFAULTED";

export interface StudentProfile {
  walletAddress: string;
  collegeEmail?: string;
  isVerified: boolean;
  verificationHash?: string;
  consentAccepted: boolean;
  reputationScore: number;
  borrowingLimit: number; // in USDC (human-readable float, e.g. 500)
  completedLoans: number;
  defaultedLoans: number;
  isRestricted: boolean;
}

export interface LoanDetails {
  loanId: string;
  borrower: string;
  principal: number; // in USDC
  interestAmount: number; // in USDC
  protocolFee: number; // in USDC
  totalDue: number; // in USDC
  amountRepaid: number; // in USDC
  outstandingBalance: number; // in USDC
  status: LoanStatus;
  createdAt: string;
  dueDate: string;
  graceEndsAt: string;
  txHash?: string;
}

export interface StudentLoanResponse {
  student: StudentProfile;
  activeLoan: LoanDetails | null;
  source: "api" | "demo";
}

export interface EligibilityResponse {
  eligible: boolean;
  reason: string;
  maxAllowedAmount: number;
  requestedAmount: number;
  interestRateBps: number;
  protocolFeeBps: number;
  durationDays: number;
  gracePeriodDays: number;
  estimatedInterest: number;
  estimatedFee: number;
  estimatedTotalDue: number;
  verificationHash: string;
  source: "api" | "demo";
}

export interface PoolSummary {
  totalSupplied: number;
  availableLiquidity: number;
  lockedLiquidity: number;
  totalRepaid: number;
  activeLoansCount: number;
  utilizationRate: number; // 0 - 100
  estimatedApy: number; // e.g., 4.2
  sponsorSubsidyPool: number;
  poolStatus: "ACTIVE" | "PAUSED";
  source: "api" | "demo";
}

export type TransactionType =
  | "DEPOSIT"
  | "WITHDRAW"
  | "DISBURSEMENT"
  | "REPAYMENT"
  | "DEFAULT"
  | "VERIFICATION";

export interface ProtocolTransaction {
  id: string;
  type: TransactionType;
  walletAddress: string;
  amount: number; // USDC
  txHash: string;
  timestamp: string;
  status: "CONFIRMED" | "PENDING" | "DEFAULTED";
  loanId?: string;
  note?: string;
}
