# CampusCred — Contract & API Interfaces

This document defines the shared interface contract across **smart contracts** (`contracts/`), **backend** (`backend/`), and **frontend** (`frontend/`). All units for `MockUSDC` use **6 decimals** (`1 USDC = 1_000_000` base units; `500 USDC = 500_000_000` base units).

---

## 1. Smart Contracts (`contracts/`)

### 1.1 `MockUSDC`
Testnet-only ERC-20 stablecoin (`decimals() == 6`) for prototype demos.

- **Key Functions:**
  - `decimals() -> uint8` (returns `6`)
  - `faucet(uint256 amount)` — mints `amount` test USDC to `msg.sender` (testnet demo only)
  - Standard ERC-20: `balanceOf(address)`, `approve(address spender, uint256 amount)`, `allowance(address owner, address spender)`, `transfer(address to, uint256 amount)`, `transferFrom(address from, address to, uint256 amount)`

---

### 1.2 `CampusCredReputation`
Tracks borrower repayment history, credit score, and dynamic borrowing limits.

- **Roles:** `DEFAULT_ADMIN_ROLE`, `UPDATER_ROLE` (granted to `CampusCredLoan`)
- **Key Functions:**
  - `getScore(address borrower) -> uint256`
  - `getBorrowingLimit(address borrower) -> uint256` (initial default: `500_000_000` = 500 USDC)
  - `isDefaulted(address borrower) -> bool`
  - `recordRepayment(address borrower, bool onTime)` (`onlyRole(UPDATER_ROLE)`)
  - `recordDefault(address borrower)` (`onlyRole(UPDATER_ROLE)`)
- **Events:**
  - `event ReputationUpdated(address indexed borrower, int256 change, uint256 newScore);`

---

### 1.3 `CampusCredTreasury`
Receives protocol service fees and sponsor-funded subsidies with role-restricted withdrawals.

- **Roles:** `DEFAULT_ADMIN_ROLE`, `TREASURER_ROLE`
- **Key Functions:**
  - `collectFee(uint256 amount)` / `depositSubsidy(uint256 amount)`
  - `withdraw(address to, uint256 amount)` (`onlyRole(TREASURER_ROLE)`)
  - `totalFees() -> uint256` / `totalSubsidies() -> uint256`

---

### 1.4 `CampusCredPool`
Stablecoin lending pool holding lender/sponsor deposits of `MockUSDC`.

- **Security:** `AccessControl`, `ReentrancyGuard`, `Pausable`, `SafeERC20`
- **Roles:** `DEFAULT_ADMIN_ROLE`, `LOAN_MANAGER_ROLE` (granted to `CampusCredLoan`)
- **Key Functions:**
  - `deposit(uint256 amount)` — lender deposits `MockUSDC` into the pool
  - `withdraw(uint256 amount)` — lender withdraws up to their supplied balance, bounded by available (unlocked) liquidity
  - `disburseLoan(address borrower, uint256 amount)` (`onlyRole(LOAN_MANAGER_ROLE)`) — transfers `amount` to borrower and locks liquidity
  - `receiveRepayment(uint256 principalAmount, uint256 interestAmount)` (`onlyRole(LOAN_MANAGER_ROLE)`) — unlocks principal and adds interest to pool
  - `availableLiquidity() -> uint256`
  - `totalSupplied() -> uint256`
  - `totalLocked() -> uint256`
  - `lenderBalance(address lender) -> uint256`
- **Events:**
  - `event LiquidityDeposited(address indexed lender, uint256 amount);`
  - `event LiquidityWithdrawn(address indexed lender, uint256 amount);`

---

### 1.5 `CampusCredLoan`
Manages the full student loan lifecycle, verification hashes, disbursements, repayments, and defaults.

- **Security:** `AccessControl`, `ReentrancyGuard`, `Pausable`, `SafeERC20`
- **Loan States:**
  `REQUESTED` → `VERIFIED` → `APPROVED` → `DISBURSED` → `ACTIVE` → `COMPLETED` (or `ACTIVE` → `OVERDUE` → `DEFAULTED`)
- **Core Risk Constants:**
  - Initial borrowing limit: `500_000_000` (500 USDC)
  - Max active loans per borrower: `1`
  - Loan duration: `30 days`
  - Grace period: `7 days`
- **Key Functions:**
  - `verifyStudent(address student, bytes32 verificationHash)` (`onlyRole(VERIFIER_ROLE)` or authorized flow)
  - `requestLoan(uint256 amount, bytes32 verificationHash) -> uint256 loanId`
  - `approveAndDisburse(uint256 loanId)` (or combined/stepped approval + disbursement from `CampusCredPool`)
  - `repayLoan(uint256 loanId, uint256 amount)` — accepts `MockUSDC` repayment, routes principal+interest to `CampusCredPool` and protocol fee to `CampusCredTreasury`, updates `CampusCredReputation`
  - `markOverdue(uint256 loanId)` — transitions `ACTIVE` loan past due date to `OVERDUE`
  - `markDefaulted(uint256 loanId)` — transitions `OVERDUE` loan past grace period to `DEFAULTED` and restricts borrower in `CampusCredReputation`
  - `getLoan(uint256 loanId)` / `getActiveLoan(address borrower)` / `getOutstandingBalance(uint256 loanId) -> uint256`
- **Required Events:**
  - `event StudentVerified(address indexed student, bytes32 verificationHash);`
  - `event LoanRequested(uint256 indexed loanId, address indexed borrower, uint256 amount);`
  - `event LoanApproved(uint256 indexed loanId, uint256 approvedAmount);`
  - `event LoanDisbursed(uint256 indexed loanId, address indexed borrower, uint256 amount);`
  - `event RepaymentMade(uint256 indexed loanId, address indexed borrower, uint256 amount);`
  - `event LoanCompleted(uint256 indexed loanId, address indexed borrower);`
  - `event LoanDefaulted(uint256 indexed loanId, address indexed borrower);`

---

## 2. Backend REST API (`backend/`)

Base URL: `http://localhost:4000` (configured via `NEXT_PUBLIC_API_URL`). Sensitive identity data remains off-chain.

### 2.1 `GET /api/health`
Health check endpoint.
- **Response (`200`):** `{ "status": "ok", "network": "testnet", "timestamp": "..." }`

### 2.2 `POST /api/students/register`
Registers a student off-chain with explicit consent.
- **Request:**
  ```json
  {
    "walletAddress": "0x...",
    "collegeEmail": "student@example.edu",
    "consentAccepted": true
  }
  ```
- **Response (`200`/`201`):** `{ "walletAddress": "0x...", "registered": true, "consentAccepted": true }`

### 2.3 `POST /api/students/verify`
Completes mock consent-based college verification and returns an on-chain-safe `bytes32` `verificationHash`.
- **Request:**
  ```json
  {
    "walletAddress": "0x...",
    "verificationType": "college_email",
    "verificationToken": "demo-token"
  }
  ```
- **Response (`200`):**
  ```json
  {
    "walletAddress": "0x...",
    "verified": true,
    "verificationHash": "0x...",
    "borrowingLimit": "500000000"
  }
  ```

### 2.4 `POST /api/loans/eligibility`
Evaluates off-chain eligibility against the 500 USDC first-loan limit, active loan count, and default status.
- **Request:**
  ```json
  {
    "walletAddress": "0x...",
    "requestedAmount": "500000000",
    "verificationHash": "0x..."
  }
  ```
- **Response (`200`):**
  ```json
  {
    "eligible": true,
    "approvedAmount": "500000000",
    "borrowingLimit": "500000000",
    "interestBps": 500,
    "feeBps": 100,
    "durationDays": 30,
    "reason": "Eligible for emergency student loan"
  }
  ```

### 2.5 `GET /api/loans/:walletAddress`
Returns the student's active loan, repayment status, borrowing limit, and reputation score.

### 2.6 `GET /api/pool/summary`
Returns pool metrics: `availableLiquidity`, `totalSupplied`, `totalLocked`, `activeLoansCount`, `totalRepaid`, and `poolStatus`.

### 2.7 `GET /api/transactions`
Returns recent protocol transactions (deposits, withdrawals, disbursements, repayments, defaults) for the `/transactions` page.
