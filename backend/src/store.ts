import crypto from 'crypto';
import {
  LoanRecord,
  PoolSummary,
  ProtocolTransaction,
  ReputationRecord,
  StudentRecord,
} from './types';

export const FIRST_LOAN_LIMIT_USDC = 500;
export const DEFAULT_DURATION_DAYS = 30;
export const DEFAULT_GRACE_PERIOD_DAYS = 7;
export const DEMO_INTEREST_RATE_PERCENT = 2.0; // 2% fixed 30-day demo interest
export const DEMO_PROTOCOL_FEE_PERCENT = 0.5; // 0.5% protocol treasury fee

class CampusCredStore {
  public students = new Map<string, StudentRecord>();
  public reputations = new Map<string, ReputationRecord>();
  public loans = new Map<string, LoanRecord[]>();
  public transactions: ProtocolTransaction[] = [];
  public poolSummary: PoolSummary;

  constructor() {
    this.poolSummary = {
      network: process.env.TESTNET_NAME || 'Sepolia Testnet',
      chainId: Number(process.env.TESTNET_CHAIN_ID || 11155111),
      assetSymbol: 'MockUSDC',
      assetDecimals: 6,
      suppliedFundsUsdc: 25000,
      availableLiquidityUsdc: 18500,
      lockedLiquidityUsdc: 6500,
      totalRepaymentsUsdc: 4250,
      protocolFeesUsdc: 125,
      activeLoansCount: 4,
      totalLoansIssued: 14,
      utilizationRatePercent: 26.0,
      estimatedApyPercent: 7.4,
      poolStatus: 'ACTIVE',
      updatedAt: new Date().toISOString(),
    };

    this.seedDemoData();
  }

  public normalizeAddress(address: string): string {
    return address.trim().toLowerCase();
  }

  public isValidAddress(address: string): boolean {
    return /^0x[a-fA-F0-9]{40}$/.test(address.trim());
  }

  public generateVerificationHash(
    walletAddress: string,
    verificationType: string,
    salt: string
  ): string {
    const digest = crypto
      .createHash('sha256')
      .update(`${this.normalizeAddress(walletAddress)}:${verificationType}:${salt}:${Date.now()}`)
      .digest('hex');
    return `0x${digest}`;
  }

  public getOrCreateDefaultReputation(walletAddress: string): ReputationRecord {
    const key = this.normalizeAddress(walletAddress);
    const existing = this.reputations.get(key);
    if (existing) {
      return existing;
    }
    return {
      walletAddress: key,
      score: 50,
      successfulRepayments: 0,
      lateRepayments: 0,
      defaultedLoans: 0,
      borrowingLimitUsdc: FIRST_LOAN_LIMIT_USDC,
      isRestricted: false,
    };
  }

  public getActiveLoan(walletAddress: string): LoanRecord | null {
    const key = this.normalizeAddress(walletAddress);
    const userLoans = this.loans.get(key) || [];
    return (
      userLoans.find((loan) =>
        ['REQUESTED', 'VERIFIED', 'APPROVED', 'DISBURSED', 'ACTIVE', 'OVERDUE'].includes(
          loan.status
        )
      ) || null
    );
  }

  public getDefaultedLoan(walletAddress: string): LoanRecord | null {
    const key = this.normalizeAddress(walletAddress);
    const userLoans = this.loans.get(key) || [];
    return userLoans.find((loan) => loan.status === 'DEFAULTED') || null;
  }

  private seedDemoData(): void {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    // 1. Active verified student with an ongoing 350 USDC loan (Hardhat Account #1)
    const student1 = '0x70997970c51812dc3a010c7d01b50e0d17dc79c8';
    this.students.set(student1, {
      walletAddress: student1,
      consentAccepted: true,
      consentTimestamp: new Date(now - 12 * dayMs).toISOString(),
      verified: true,
      verificationType: 'college_email',
      verificationHash:
        '0x4a7f2c9e8b1d0f3a6e5c4b2a1d9f8e7c6b5a4d3c2b1a0f9e8d7c6b5a4f3e2d1c',
      verifiedAt: new Date(now - 12 * dayMs).toISOString(),
      registeredAt: new Date(now - 12 * dayMs).toISOString(),
    });
    this.reputations.set(student1, {
      walletAddress: student1,
      score: 65,
      successfulRepayments: 1,
      lateRepayments: 0,
      defaultedLoans: 0,
      borrowingLimitUsdc: 500,
      isRestricted: false,
    });
    this.loans.set(student1, [
      {
        loanId: 101,
        walletAddress: student1,
        principalUsdc: 350,
        interestUsdc: 7,
        protocolFeeUsdc: 1.75,
        totalDueUsdc: 358.75,
        repaidUsdc: 100,
        status: 'ACTIVE',
        durationDays: DEFAULT_DURATION_DAYS,
        gracePeriodDays: DEFAULT_GRACE_PERIOD_DAYS,
        disbursedAt: new Date(now - 10 * dayMs).toISOString(),
        dueDate: new Date(now + 20 * dayMs).toISOString(),
        txHash:
          '0x9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c',
      },
    ]);

    // 2. Verified student with completed loan & boosted 750 USDC limit (Hardhat Account #2)
    const student2 = '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc';
    this.students.set(student2, {
      walletAddress: student2,
      consentAccepted: true,
      consentTimestamp: new Date(now - 45 * dayMs).toISOString(),
      verified: true,
      verificationType: 'college_email',
      verificationHash:
        '0x7e6d5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e6d',
      verifiedAt: new Date(now - 45 * dayMs).toISOString(),
      registeredAt: new Date(now - 45 * dayMs).toISOString(),
    });
    this.reputations.set(student2, {
      walletAddress: student2,
      score: 85,
      successfulRepayments: 2,
      lateRepayments: 0,
      defaultedLoans: 0,
      borrowingLimitUsdc: 750,
      isRestricted: false,
    });
    this.loans.set(student2, [
      {
        loanId: 94,
        walletAddress: student2,
        principalUsdc: 500,
        interestUsdc: 10,
        protocolFeeUsdc: 2.5,
        totalDueUsdc: 512.5,
        repaidUsdc: 512.5,
        status: 'COMPLETED',
        durationDays: DEFAULT_DURATION_DAYS,
        gracePeriodDays: DEFAULT_GRACE_PERIOD_DAYS,
        disbursedAt: new Date(now - 40 * dayMs).toISOString(),
        dueDate: new Date(now - 10 * dayMs).toISOString(),
        txHash:
          '0x3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b',
      },
    ]);

    // 3. Defaulted student restricted from future borrowing (Hardhat Account #3)
    const student3 = '0x90f79bf6eb2c4f870365e785982e1f101e93b906';
    this.students.set(student3, {
      walletAddress: student3,
      consentAccepted: true,
      consentTimestamp: new Date(now - 50 * dayMs).toISOString(),
      verified: true,
      verificationType: 'student_id',
      verificationHash:
        '0x1f2e3d4c5b6a798899aabbccddeeff00112233445566778899aabbccddeeff00',
      verifiedAt: new Date(now - 50 * dayMs).toISOString(),
      registeredAt: new Date(now - 50 * dayMs).toISOString(),
    });
    this.reputations.set(student3, {
      walletAddress: student3,
      score: 20,
      successfulRepayments: 0,
      lateRepayments: 1,
      defaultedLoans: 1,
      borrowingLimitUsdc: 0,
      isRestricted: true,
    });
    this.loans.set(student3, [
      {
        loanId: 88,
        walletAddress: student3,
        principalUsdc: 450,
        interestUsdc: 9,
        protocolFeeUsdc: 2.25,
        totalDueUsdc: 461.25,
        repaidUsdc: 0,
        status: 'DEFAULTED',
        durationDays: DEFAULT_DURATION_DAYS,
        gracePeriodDays: DEFAULT_GRACE_PERIOD_DAYS,
        disbursedAt: new Date(now - 48 * dayMs).toISOString(),
        dueDate: new Date(now - 18 * dayMs).toISOString(),
        txHash:
          '0x5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c',
      },
    ]);

    // 4. Recent protocol transactions for Transaction History page
    this.transactions = [
      {
        id: 'tx-1001',
        type: 'deposit',
        walletAddress: '0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266',
        amountUsdc: 15000,
        status: 'CONFIRMED',
        txHash:
          '0xa1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0',
        timestamp: new Date(now - 15 * dayMs).toISOString(),
        description: 'Sponsor liquidity deposit to CampusCredPool',
      },
      {
        id: 'tx-1002',
        type: 'deposit',
        walletAddress: '0x15d34aaf54267db7d7c367839aaf71a00a2c6a65',
        amountUsdc: 10000,
        status: 'CONFIRMED',
        txHash:
          '0xb2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef01a',
        timestamp: new Date(now - 14 * dayMs).toISOString(),
        description: 'Lender liquidity deposit to CampusCredPool',
      },
      {
        id: 'tx-1003',
        type: 'verification',
        walletAddress: student1,
        amountUsdc: 0,
        status: 'CONFIRMED',
        txHash:
          '0xc3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef01ab2',
        timestamp: new Date(now - 12 * dayMs).toISOString(),
        description: 'Off-chain student verification hash anchored',
      },
      {
        id: 'tx-1004',
        type: 'disbursement',
        walletAddress: student1,
        amountUsdc: 350,
        status: 'CONFIRMED',
        txHash:
          '0x9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c',
        timestamp: new Date(now - 10 * dayMs).toISOString(),
        description: 'Emergency tuition loan #101 disbursed',
        loanId: 101,
      },
      {
        id: 'tx-1005',
        type: 'repayment',
        walletAddress: student1,
        amountUsdc: 100,
        status: 'CONFIRMED',
        txHash:
          '0xd4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef01ab2c3',
        timestamp: new Date(now - 4 * dayMs).toISOString(),
        description: 'Partial repayment on loan #101',
        loanId: 101,
      },
      {
        id: 'tx-1006',
        type: 'repayment',
        walletAddress: student2,
        amountUsdc: 512.5,
        status: 'CONFIRMED',
        txHash:
          '0x3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b',
        timestamp: new Date(now - 10 * dayMs).toISOString(),
        description: 'Full repayment & completion of loan #94 (+15 reputation)',
        loanId: 94,
      },
      {
        id: 'tx-1007',
        type: 'default',
        walletAddress: student3,
        amountUsdc: 461.25,
        status: 'CONFIRMED',
        txHash:
          '0x5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c',
        timestamp: new Date(now - 11 * dayMs).toISOString(),
        description: 'Loan #88 marked DEFAULTED after 7-day grace period',
        loanId: 88,
      },
    ];
  }
}

export const store = new CampusCredStore();
