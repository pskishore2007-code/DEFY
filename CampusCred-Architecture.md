# CampusCred — Technical Architecture

## 1. Architecture overview

CampusCred uses three layers:

1. **Frontend:** student and lender interfaces.
2. **Backend:** consent-based verification and loan-limit calculation.
3. **Blockchain:** lending pool, loan escrow, repayment, and reputation contracts.

The prototype runs on an EVM-compatible testnet using testnet USDC. Sensitive identity and financial information remains off-chain.

```mermaid
flowchart TB
    Student[Student Web App]
    Lender[Lender / Sponsor Dashboard]
    Wallet[Wallet Provider]

    API[Backend API]
    Verify[Consent-Based Verification Service]
    Risk[Loan Limit Engine]
    DB[(Off-chain Database)]

    Pool[Stablecoin Lending Pool]
    Loan[Loan Escrow Contract]
    Reputation[Reputation Contract]
    Treasury[Protocol Fee Treasury]
    Token[Testnet USDC]

    Student --> Wallet
    Lender --> Wallet
    Student --> API
    Lender --> API
    API --> Verify
    Verify --> DB
    API --> Risk
    Risk --> DB
    Wallet --> Pool
    Wallet --> Loan
    Pool --> Token
    Pool --> Loan
    Loan --> Reputation
    Loan --> Treasury
    Loan --> Token
    API -->|Read events and status| Pool
    API -->|Read events and status| Loan
    API -->|Read reputation| Reputation
```

## 2. Smart contracts

### `CampusCredPool`

- Accepts lender and sponsor deposits.
- Tracks available and supplied liquidity.
- Sends approved loan funds to the loan contract.
- Receives repayments and returns lender funds.
- Prevents withdrawal of funds locked in active loans.

### `CampusCredLoan`

- Creates loan agreements.
- Stores borrower, amount, interest, due date, and status.
- Releases funds after approval.
- Accepts repayments and calculates outstanding balance.
- Marks overdue and defaulted loans.
- Sends repayments to the pool and fees to the treasury.

### `CampusCredReputation`

- Records successful, late, and defaulted repayments.
- Updates borrower reputation and future loan limits.
- Prevents duplicate or unauthorized score updates.

### `CampusCredTreasury`

- Receives protocol service fees.
- Records sponsor-funded subsidies.
- Supports future protection-pool functionality.
- Allows only approved administrative withdrawals.

## 3. Loan state machine

```text
REQUESTED → VERIFIED → APPROVED → DISBURSED → ACTIVE → REPAID → COMPLETED
                                                    ↓
                                                 OVERDUE
                                                    ↓
                                                 DEFAULTED
```

- `REQUESTED`: student submits a loan request.
- `VERIFIED`: eligibility and consent checks are complete.
- `APPROVED`: limit and liquidity checks pass.
- `DISBURSED`: stablecoins are transferred.
- `ACTIVE`: repayment period is running.
- `OVERDUE`: due date passed without full repayment.
- `COMPLETED`: pool, lender, fee, and reputation records are updated.
- `DEFAULTED`: grace period expired and future borrowing is restricted.

## 4. Data boundary

### Off-chain data

Names, college details, contact information, verification documents, consent records, bank transaction information, risk inputs, and application metadata remain off-chain.

### On-chain data

Only the borrower wallet, loan amount, interest, due date, status, repayment events, reputation result, verification hash, pool liquidity, and protocol fees are recorded on-chain.

No passport, Aadhaar document, bank statement, private key, or personal document is stored on-chain.

## 5. Initial risk rules

- Only verified students may request loans.
- First-loan limit: 500 testnet USDC.
- Maximum active loans: one per student.
- Loan duration: 30 days.
- Grace period: 7 days.
- Interest and protocol fee: fixed demo values in configuration.
- Optional guarantor or sponsor approval for additional protection.
- Successful repayment increases the next borrowing limit.
- Default temporarily blocks new borrowing.

The backend calculates eligibility, but the smart contract enforces the final approved amount and configured maximums.

## 6. Backend API

### `POST /api/students/register`

```json
{
  "walletAddress": "0x...",
  "collegeEmail": "student@example.edu",
  "consentAccepted": true
}
```

### `POST /api/students/verify`

```json
{
  "walletAddress": "0x...",
  "verificationType": "college_email",
  "verificationToken": "demo-token"
}
```

### `POST /api/loans/eligibility`

```json
{
  "walletAddress": "0x...",
  "requestedAmount": "500000000000000000000",
  "verificationHash": "0x..."
}
```

### `GET /api/loans/:walletAddress`

Returns the student’s active loan, repayment status, and current borrowing limit.

### `GET /api/pool/summary`

Returns available liquidity, active loans, supplied funds, repayments, and pool status.

## 7. Required events

```solidity
event StudentVerified(address indexed student, bytes32 verificationHash);
event LoanRequested(uint256 indexed loanId, address indexed borrower, uint256 amount);
event LoanApproved(uint256 indexed loanId, uint256 approvedAmount);
event LoanDisbursed(uint256 indexed loanId, address indexed borrower, uint256 amount);
event RepaymentMade(uint256 indexed loanId, address indexed borrower, uint256 amount);
event LoanCompleted(uint256 indexed loanId, address indexed borrower);
event LoanDefaulted(uint256 indexed loanId, address indexed borrower);
event ReputationUpdated(address indexed borrower, int256 change, uint256 newScore);
event LiquidityDeposited(address indexed lender, uint256 amount);
event LiquidityWithdrawn(address indexed lender, uint256 amount);
```

## 8. Demo flow

1. Sponsor connects a wallet and deposits testnet USDC.
2. Student connects a wallet and completes mock college verification.
3. Student requests a 500 USDC emergency loan.
4. Backend checks eligibility and configured limits.
5. Smart contract disburses testnet USDC.
6. Student makes a repayment.
7. Contract records repayment and updates reputation.
8. Dashboard displays loan, pool, and transaction history.
9. A second scenario demonstrates overdue status and restricted future borrowing.

## 9. Security controls

- OpenZeppelin access control.
- Reentrancy protection.
- Safe ERC-20 transfers.
- Pausable emergency controls.
- Maximum loan, interest, and fee limits.
- One active loan per borrower.
- Duplicate-repayment protection.
- Strict authorization for reputation updates.
- No secrets committed to GitHub.
- Testnet-only configuration.

## 10. Acceptance criteria

- A verified student can request and receive testnet USDC.
- Loan state changes are recorded correctly on-chain.
- Repayment updates loan status and reputation.
- A lender can deposit and view pool activity.
- A default scenario restricts future borrowing.
- No sensitive information is stored on-chain.
- Contract and application edge-case tests pass.

## 11. Production disclaimer

CampusCred is an educational hackathon prototype. It does not provide financial advice, issue real loans, custody real funds, or guarantee repayment. A production deployment would require professional security audits, legal review, regulatory compliance, and responsible-lending controls.
