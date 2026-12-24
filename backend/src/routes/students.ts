import { Router, Request, Response } from 'express';
import { store } from '../store';
import { VerificationType } from '../types';

const router = Router();

const VALID_VERIFICATION_TYPES: VerificationType[] = [
  'college_email',
  'student_id',
  'digilocker_mock',
];

function toBaseUnits(usdc: number): string {
  return Math.round(usdc * 1_000_000).toString();
}

/**
 * POST /api/students/register
 * Registers a student off-chain with explicit consent. Sensitive PII stays off-chain.
 */
router.post('/register', (req: Request, res: Response): void => {
  const { walletAddress, collegeEmail, consentAccepted } = req.body ?? {};

  if (!walletAddress || typeof walletAddress !== 'string' || !store.isValidAddress(walletAddress)) {
    res.status(400).json({ error: 'Valid Ethereum walletAddress is required.' });
    return;
  }

  if (
    !collegeEmail ||
    typeof collegeEmail !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(collegeEmail.trim())
  ) {
    res.status(400).json({ error: 'Valid collegeEmail is required.' });
    return;
  }

  if (consentAccepted !== true) {
    res.status(400).json({
      error: 'Explicit consent (consentAccepted: true) is required for off-chain verification.',
    });
    return;
  }

  const normalized = store.normalizeAddress(walletAddress);
  const now = new Date().toISOString();
  const existing = store.students.get(normalized);

  store.students.set(normalized, {
    walletAddress: normalized,
    consentAccepted: true,
    consentTimestamp: now,
    verified: existing?.verified ?? false,
    verificationType: existing?.verificationType,
    verificationHash: existing?.verificationHash,
    verifiedAt: existing?.verifiedAt,
    registeredAt: existing?.registeredAt ?? now,
    applicationMetadata: existing?.applicationMetadata,
  });

  if (!store.reputations.has(normalized)) {
    store.reputations.set(normalized, store.getOrCreateDefaultReputation(normalized));
  }

  res.status(existing ? 200 : 201).json({
    walletAddress: normalized,
    registered: true,
    consentAccepted: true,
    consentTimestamp: now,
  });
});

/**
 * POST /api/students/verify
 * Completes mock consent-based college verification and returns a bytes32 verificationHash.
 */
router.post('/verify', (req: Request, res: Response): void => {
  const { walletAddress, verificationType, verificationToken } = req.body ?? {};

  if (!walletAddress || typeof walletAddress !== 'string' || !store.isValidAddress(walletAddress)) {
    res.status(400).json({ error: 'Valid Ethereum walletAddress is required.' });
    return;
  }

  const vType: VerificationType = VALID_VERIFICATION_TYPES.includes(verificationType)
    ? verificationType
    : 'college_email';

  if (!verificationToken || typeof verificationToken !== 'string' || verificationToken.trim().length < 3) {
    res.status(400).json({ error: 'A valid verificationToken is required.' });
    return;
  }

  const normalized = store.normalizeAddress(walletAddress);
  const student = store.students.get(normalized);

  if (!student || !student.consentAccepted) {
    res.status(403).json({ error: 'Student consent must be accepted before verification.' });
    return;
  }

  const verificationHash = store.generateVerificationHash(
    normalized,
    vType,
    verificationToken.trim()
  );
  const verifiedAt = new Date().toISOString();

  student.verified = true;
  student.verificationType = vType;
  student.verificationHash = verificationHash;
  student.verifiedAt = verifiedAt;
  store.students.set(normalized, student);

  const reputation = store.getOrCreateDefaultReputation(normalized);
  store.reputations.set(normalized, reputation);

  store.transactions.unshift({
    id: `tx-${Date.now()}`,
    type: 'verification',
    walletAddress: normalized,
    amountUsdc: 0,
    status: 'CONFIRMED',
    txHash: verificationHash,
    timestamp: verifiedAt,
    description: `Off-chain student verification (${vType}) hash anchored`,
  });

  res.status(200).json({
    walletAddress: normalized,
    verified: true,
    verificationType: vType,
    verificationHash,
    verifiedAt,
    borrowingLimit: toBaseUnits(reputation.borrowingLimitUsdc),
    borrowingLimitUsdc: reputation.borrowingLimitUsdc,
  });
});

export default router;
