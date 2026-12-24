export type LoanStatus =
  | 'REQUESTED'
  | 'VERIFIED'
  | 'APPROVED'
  | 'DISBURSED'
  | 'ACTIVE'
  | 'REPAID'
  | 'COMPLETED'
  | 'OVERDUE'
  | 'DEFAULTED';

export type VerificationType = 'college_email' | 'student_id' | 'digilocker_mock';

export type TransactionType =
  | 'deposit'
  | 'withdraw'
  | 'disbursement'
  | 'repayment'
  | 'default'
  | 'verification';

export interface StudentRecord {
  walletAddress: string;
  consentAccepted: boolean;
  consentTimestamp: string;
  verified: boolean;
  verificationType?: VerificationType;
  verificationHash?: string;
  verifiedAt?: string;
  registeredAt: string;
  applicationMetadata?: { lastEligibilityCheckAt?: string; lastRequestedAmountUsdc?: number };
}

export interface ReputationRecord {
  walletAddress: string;
  score: number;
  successfulRepayments: number;
  lateRepayments: number;
  defaultedLoans: number;
  borrowingLimitUsdc: number;
  isRestricted: boolean;
}

export interface LoanRecord {
  loanId: number;
  walletAddress: string;
  principalUsdc: number;
  interestUsdc: number;
  protocolFeeUsdc: number;
  totalDueUsdc: number;
  repaidUsdc: number;
  status: LoanStatus;
  durationDays: number;
  gracePeriodDays: number;
  disbursedAt: string;
  dueDate: string;
  txHash: string;
}

export interface PoolSummary {
  network: string;
  chainId: number;
  assetSymbol: string;
  assetDecimals: number;
  suppliedFundsUsdc: number;
  availableLiquidityUsdc: number;
  lockedLiquidityUsdc: number;
  totalRepaymentsUsdc: number;
  protocolFeesUsdc: number;
  activeLoansCount: number;
  totalLoansIssued: number;
  utilizationRatePercent: number;
  estimatedApyPercent: number;
  poolStatus: 'ACTIVE' | 'PAUSED' | 'LOW_LIQUIDITY';
  updatedAt: string;
}

export interface ProtocolTransaction {
  id: string;
  type: TransactionType;
  walletAddress: string;
  amountUsdc: number;
  status: 'CONFIRMED' | 'PENDING' | 'FAILED';
  txHash: string;
  timestamp: string;
  description: string;
  loanId?: number;
}

export interface EligibilityCheckResult {
  eligible: boolean;
  walletAddress: string;
  requestedAmountUsdc: number;
  requestedAmountBaseUnits: string;
  maxAllowedUsdc: number;
  isVerified: boolean;
  hasActiveLoan: boolean;
  isDefaulted: boolean;
  reasons: string[];
  terms: {
    durationDays: number;
    gracePeriodDays: number;
    interestRatePercent: number;
    protocolFeePercent: number;
    estimatedInterestUsdc: number;
    estimatedFeeUsdc: number;
    totalRepaymentUsdc: number;
  };
  verificationHash?: string;
}
