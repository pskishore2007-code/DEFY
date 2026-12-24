import { Router, Request, Response } from 'express';
import {
  DEFAULT_DURATION_DAYS,
  DEFAULT_GRACE_PERIOD_DAYS,
  FIRST_LOAN_LIMIT_USDC,
  store,
} from '../store';

const router = Router();

const INTEREST_BPS = 500; // 5.00%
const FEE_BPS = 100; // 1.00%
const SMART_CONTRACT_MAX_USDC = 2_000;

function toBaseUnits(usdc: number): string {
  return Math.round(usdc * 1_000_000).toString();
}

/**
 * Parses requestedAmount whether provided as human-readable USDC (e.g. 500 or "500"),
 * 6-decimal MockUSDC base units (e.g. "500000000"), or 18-decimal wei (e.g. "500000000000000000000").
 */
function parseRequestedUsdc(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;

  if (num >= 1e15) {
    return num / 1e18;
  }
  if (num >= 1_000_000) {
    return num / 1_000_000;
  }
  return num;
}

/**
 * POST /api/loans/eligibility
 * Evaluates off-chain eligibility against first-loan 500 USDC limit, active loan, and default status.
 */
router.post('/eligibility', (req: Request, res: Response): void => {
  const { walletAddress, requestedAmount, verificationHash } = req.body ?? {};

  if (!walletAddress || typeof walletAddress !== 'string' || !store.isValidAddress(walletAddress)) {
    res.status(400).json({ error: 'Valid Ethereum walletAddress is required.' });
    return;
  }

  const requestedUsdc = parseRequestedUsdc(requestedAmount);
  if (requestedUsdc === null) {
    res.status(400).json({ error: 'requestedAmount must be a positive number or base-unit string.' });
    return;
  }
  if (requestedUsdc > SMART_CONTRACT_MAX_USDC) {
    res.status(422).json({
      error: `requestedAmount cannot exceed the smart-contract maximum of ${SMART_CONTRACT_MAX_USDC} USDC.`,
      maxContractAmountUsdc: SMART_CONTRACT_MAX_USDC,
    });
    return;
  }

  const normalized = store.normalizeAddress(walletAddress);
  const student = store.students.get(normalized);
  const reputation = store.getOrCreateDefaultReputation(normalized);
  const activeLoan = store.getActiveLoan(normalized);
  const defaultedLoan = store.getDefaultedLoan(normalized);

  const isVerified = Boolean(student?.verified && student.consentAccepted);
  const hashMatches =
    !verificationHash ||
    !student?.verificationHash ||
    student.verificationHash.toLowerCase() === String(verificationHash).trim().toLowerCase();

  const hasActiveLoan = activeLoan !== null;
  const isDefaulted = reputation.isRestricted || reputation.defaultedLoans > 0 || defaultedLoan !== null;

  // Enforce 500 USDC first-loan limit if student has 0 successful repayments
  const maxAllowedUsdc = isDefaulted
    ? 0
    : reputation.successfulRepayments === 0
      ? Math.min(reputation.borrowingLimitUsdc, FIRST_LOAN_LIMIT_USDC)
      : Math.min(reputation.borrowingLimitUsdc, SMART_CONTRACT_MAX_USDC);

  const reasons: string[] = [];

  if (!isVerified) {
    reasons.push('Student off-chain verification is not completed.');
  } else if (!hashMatches) {
    reasons.push('Provided verificationHash does not match the student verification record.');
  }

  if (isDefaulted) {
    reasons.push('Borrowing is restricted due to a prior defaulted loan.');
  }

  if (hasActiveLoan) {
    reasons.push('Borrower already has an active loan (maximum 1 active loan per student).');
  }

  if (!isDefaulted && requestedUsdc > maxAllowedUsdc) {
    reasons.push(
      `Requested amount (${requestedUsdc} USDC) exceeds borrowing limit of ${maxAllowedUsdc} USDC.`
    );
  }

  if (requestedUsdc > store.poolSummary.availableLiquidityUsdc) {
    reasons.push(
      `Requested amount exceeds available pool liquidity (${store.poolSummary.availableLiquidityUsdc} USDC).`
    );
  }

  if (student) {
    student.applicationMetadata = {
      ...student.applicationMetadata,
      lastEligibilityCheckAt: new Date().toISOString(),
      lastRequestedAmountUsdc: requestedUsdc,
    };
  }

  const eligible = reasons.length === 0;
  const approvedUsdc = eligible ? requestedUsdc : 0;
  const estimatedInterestUsdc = Number(((requestedUsdc * INTEREST_BPS) / 10000).toFixed(2));
  const estimatedFeeUsdc = Number(((requestedUsdc * FEE_BPS) / 10000).toFixed(2));

  res.status(200).json({
    eligible,
    walletAddress: normalized,
    approvedAmount: toBaseUnits(approvedUsdc),
    approvedAmountUsdc: approvedUsdc,
    borrowingLimit: toBaseUnits(maxAllowedUsdc),
    borrowingLimitUsdc: maxAllowedUsdc,
    requestedAmountUsdc: requestedUsdc,
    requestedAmountBaseUnits: toBaseUnits(requestedUsdc),
    interestBps: INTEREST_BPS,
    feeBps: FEE_BPS,
    durationDays: DEFAULT_DURATION_DAYS,
    gracePeriodDays: DEFAULT_GRACE_PERIOD_DAYS,
    isVerified,
    hasActiveLoan,
    isDefaulted,
    reason: eligible ? 'Eligible for emergency student loan' : reasons[0],
    reasons,
    terms: {
      durationDays: DEFAULT_DURATION_DAYS,
      gracePeriodDays: DEFAULT_GRACE_PERIOD_DAYS,
      interestRatePercent: INTEREST_BPS / 100,
      protocolFeePercent: FEE_BPS / 100,
      estimatedInterestUsdc,
      estimatedFeeUsdc,
      totalRepaymentUsdc: Number(
        (requestedUsdc + estimatedInterestUsdc + estimatedFeeUsdc).toFixed(2)
      ),
    },
    verificationHash: student?.verificationHash ?? null,
  });
});

/**
 * GET /api/loans/:walletAddress
 * Returns the student's active loan, repayment status, borrowing limit, and reputation.
 */
router.get('/:walletAddress', (req: Request, res: Response): void => {
  const walletAddress = String(req.params.walletAddress || '');

  if (!store.isValidAddress(walletAddress)) {
    res.status(400).json({ error: 'Invalid Ethereum walletAddress.' });
    return;
  }

  const normalized = store.normalizeAddress(walletAddress);
  const student = store.students.get(normalized);
  const reputation = store.getOrCreateDefaultReputation(normalized);
  const loanHistory = store.loans.get(normalized) || [];
  const activeLoan = store.getActiveLoan(normalized);

  const outstandingUsdc = activeLoan
    ? Number(Math.max(0, activeLoan.totalDueUsdc - activeLoan.repaidUsdc).toFixed(2))
    : 0;

  res.status(200).json({
    walletAddress: normalized,
    verified: Boolean(student?.verified),
    consentAccepted: Boolean(student?.consentAccepted),
    verificationHash: student?.verificationHash ?? null,
    borrowingLimit: toBaseUnits(reputation.borrowingLimitUsdc),
    borrowingLimitUsdc: reputation.borrowingLimitUsdc,
    reputation: {
      score: reputation.score,
      successfulRepayments: reputation.successfulRepayments,
      lateRepayments: reputation.lateRepayments,
      defaultedLoans: reputation.defaultedLoans,
      isRestricted: reputation.isRestricted,
    },
    activeLoan: activeLoan
      ? {
          ...activeLoan,
          outstandingUsdc,
          outstandingBaseUnits: toBaseUnits(outstandingUsdc),
          principalBaseUnits: toBaseUnits(activeLoan.principalUsdc),
          totalDueBaseUnits: toBaseUnits(activeLoan.totalDueUsdc),
          repaidBaseUnits: toBaseUnits(activeLoan.repaidUsdc),
        }
      : null,
    repaymentStatus: activeLoan
      ? activeLoan.status === 'OVERDUE'
        ? 'OVERDUE'
        : activeLoan.repaidUsdc > 0
          ? 'PARTIAL'
          : 'PENDING'
      : reputation.defaultedLoans > 0
        ? 'DEFAULTED'
        : 'NONE',
    loanHistory,
  });
});

export default router;
