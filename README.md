# CampusCred

**A responsible DeFi micro-credit protocol for verified college students.**

[![Frontend](https://img.shields.io/badge/Frontend-Next.js%2014%20%7C%20TypeScript-059669?style=flat-square)](https://defy-app-six.vercel.app/)
[![Backend](https://img.shields.io/badge/Backend-Express%20%7C%20Render-0f172a?style=flat-square)](https://campuscred-backend-7trc.onrender.com/api/health)
[![Contracts](https://img.shields.io/badge/Contracts-Solidity%200.8.20%20%7C%20OpenZeppelin-334155?style=flat-square)](#smart-contract-architecture)
[![Network](https://img.shields.io/badge/Network-Testnet%20Only%20(MockUSDC)-d97706?style=flat-square)](#security-and-privacy-principles)

CampusCred pairs consent-based off-chain student verification with transparent, fixed-term testnet USDC loans—helping students cover urgent academic expenses while building a verifiable on-chain repayment record.

> **Testnet Hackathon Prototype:** CampusCred uses a local Hardhat chain or EVM testnets and `MockUSDC` only. **No real money is involved**, and it must not be used with real funds or for production lending.

## Live Demo

| Service | URL | Notes |
|---|---|---|
| **Web App (Vercel)** | https://defy-app-six.vercel.app/ | Student & Lender Dashboards, Verification, Loan Flow, Transaction Ledger |
| **Backend API (Render)** | https://campuscred-backend-7trc.onrender.com | Off-chain consent, verification & risk-limit engine |
| **API Health Check** | https://campuscred-backend-7trc.onrender.com/api/health | Returns `200 OK` JSON status *(free tier may take ~30s to wake from idle)* |

## Problem

Students can face urgent education and living costs while waiting for conventional support. Small, short-term credit can be difficult to access, and borrowers may not have a transparent way to demonstrate repayment history.

## Solution

CampusCred demonstrates a small-loan flow in which a student connects an EVM wallet, completes mock enrollment verification, reviews a borrowing limit and loan terms, and submits a request. Sponsors can supply MockUSDC liquidity. Authorized roles review and disburse requests, while repayments and reputation changes are recorded by the contracts.

The first-loan cap is 500 MockUSDC. The demo loan term is 30 days, followed by a 7-day grace period. The contracts use 5% demo interest and a 1% protocol fee by default; these rates are configurable by the contract administrator within contract-enforced caps.

## Key features

- MetaMask connection for supported EVM testnets and local Hardhat.
- Mock college verification with explicit consent before verification.
- Off-chain student API that validates a college email for the mock flow and discards it; it does not retain the submitted email or verification token.
- MockUSDC faucet for test assets.
- Sponsor deposits and lender withdrawals limited by lender balance and available pool liquidity.
- Role-gated verification, loan approval, disbursement, and reputation updates.
- One active loan per student, a 500 MockUSDC initial cap, 30-day duration, and 7-day grace period.
- Fixed demo interest and protocol fees, with treasury accounting.
- Repayment history, reputation updates, borrowing-limit changes, overdue handling, and default restrictions.
- Student and sponsor dashboards, transaction history, and a local-chain judge walkthrough.
- Access control, pausing, reentrancy protection, input validation, and safe ERC-20 transfers in the contracts.

## Architecture

```mermaid
flowchart LR
  Student[Student browser] -->|MetaMask / ethers.js| EVM[Local Hardhat or EVM testnet]
  Sponsor[Sponsor browser] -->|MockUSDC deposit / withdrawal| Pool[CampusCredPool]
  EVM --> Token[MockUSDC]
  EVM --> Pool
  EVM --> Loan[CampusCredLoan]
  EVM --> Rep[CampusCredReputation]
  EVM --> Treasury[CampusCredTreasury]
  Student -->|REST API: consent, mock verification, eligibility| API[Express API]
  Sponsor -->|Read on-chain balances and events| EVM
  API -->|In-memory demo records| Store[(Demo store)]
  Judge[Local judge walkthrough] -->|Local-only unlocked Hardhat accounts| EVM
```

The frontend is a Next.js App Router application. It uses the Express API for consent and mock verification workflows, and ethers.js/MetaMask for wallet and contract interactions. The API’s demo store is in memory and resets when the server restarts. Contract state and events are public on the selected EVM chain.

## Smart-contract architecture

| Contract | Responsibility |
|---|---|
| `MockUSDC` | Six-decimal test token with a capped per-call faucet for local/testnet demos. |
| `CampusCredPool` | Sponsor deposits, lender balances, available liquidity, loan disbursement, repayment accounting, and withdrawal checks. |
| `CampusCredLoan` | Student verification anchor, loan requests, role-gated approval/disbursement, repayment, due dates, overdue state, and defaults. |
| `CampusCredReputation` | Repayment counters, score and borrowing-limit changes, and restrictions after default. |
| `CampusCredTreasury` | Protocol fee and subsidy accounting with role-restricted withdrawals. |

`CampusCredLoan` receives `LOAN_CONTRACT_ROLE` in the pool, `FEE_COLLECTOR_ROLE` in the treasury, and `UPDATER_ROLE` in the reputation contract during deployment. Admin, verifier, approver, pauser, and treasury roles are managed with OpenZeppelin `AccessControl`.

## Student loan lifecycle

```mermaid
stateDiagram-v2
  [*] --> REQUESTED: verified student requests within limit
  REQUESTED --> VERIFIED: verifier role
  VERIFIED --> APPROVED: approver role and pool liquidity check
  APPROVED --> ACTIVE: approver disburses and 30-day clock starts
  ACTIVE --> COMPLETED: full repayment
  ACTIVE --> OVERDUE: due date passes
  OVERDUE --> COMPLETED: repayment within grace period
  ACTIVE --> DEFAULTED: grace period expires
  OVERDUE --> DEFAULTED: grace period expires
  COMPLETED --> [*]
  DEFAULTED --> [*]
```

Only one requested, verified, approved, disbursed, active, or overdue loan may exist for a student at a time. Successful on-time repayment increases reputation and the borrowing limit. A default reduces reputation, sets the borrowing limit to zero, and restricts future requests until an administrator clears the restriction.

## Lender lifecycle

```mermaid
sequenceDiagram
  actor Sponsor
  participant Token as MockUSDC
  participant Pool as CampusCredPool
  participant Loan as CampusCredLoan
  Sponsor->>Token: Approve pool allowance
  Sponsor->>Pool: Deposit MockUSDC
  Note over Pool: Track lender balance and pool liquidity
  Loan->>Pool: Disburse approved principal
  Note over Pool: Unavailable liquidity cannot be withdrawn
  Loan->>Pool: Receive principal and interest on full repayment
  Sponsor->>Pool: Withdraw up to lender share and available liquidity
```

## Technology stack

- **Web:** Next.js 14, React, TypeScript, Tailwind CSS, lucide-react
- **Wallet and EVM:** MetaMask, ethers.js v6
- **Contracts:** Solidity 0.8.20, OpenZeppelin Contracts 5, Hardhat
- **API:** Node.js, Express, TypeScript
- **Test assets:** CampusCred `MockUSDC`, six decimals
- **Networks configured:** Local Hardhat (31337), Sepolia (11155111), Polygon Amoy (80002)

## Repository structure

```text
.
├── backend/
│   ├── src/index.ts                 # Express API entry point
│   ├── src/routes/                  # Student, loan, pool, and transaction routes
│   ├── src/store.ts                 # In-memory demo records and pool summary
│   └── .env.example
├── contracts/
│   ├── MockUSDC.sol
│   ├── CampusCredPool.sol
│   ├── CampusCredLoan.sol
│   ├── CampusCredReputation.sol
│   ├── CampusCredTreasury.sol
│   └── ReentrantMockUSDC.sol        # Callback token used by reentrancy tests
├── docs/interfaces.md              # Contract events and REST interface notes
├── frontend/
│   ├── src/app/                     # Landing, student, lender, loan, demo pages and API route
│   ├── src/components/              # Shared navigation and status components
│   ├── src/context/WalletContext.tsx
│   ├── src/lib/                     # Contract interfaces and API client
│   └── .env.example
├── scripts/deploy.ts                # Testnet-gated deployment and role setup
├── test/CampusCred.test.ts          # Contract lifecycle, access, and edge-case tests
├── deployment.json                  # Most recent deployment manifest
├── hardhat.config.ts
└── .env.example                     # Root deployment and backend template
```

## Local setup

Use Node.js and npm. Commands below use npm from the repository root and separate terminals for long-running services.

### Install dependencies

```bash
npm install
cd frontend && npm install
cd ../backend && npm install
```

### Configure environment

Copy `.env.example` to `.env` for Hardhat and backend settings. Copy `frontend/.env.example` to `frontend/.env.local` after deployment and fill in the addresses from `deployment.json`. Copy `backend/.env.example` to `backend/.env` if backend values need customization.

Do not commit local env files. `DEPLOYER_PRIVATE_KEY` belongs only in the root `.env` for a disposable testnet deployer; never place it in frontend or backend configuration.

### Run the app

```bash
# Terminal 1: API
cd backend
npm run dev

# Terminal 2: web app
cd frontend
npm run dev
```

The frontend is served at `http://localhost:3000`; the API defaults to `http://localhost:4000`.

## Deployment instructions

CampusCred deployment is explicitly restricted by `scripts/deploy.ts` to `hardhat`/`localhost` chain 31337, Sepolia, and Polygon Amoy. A network name with a mismatched chain ID, an unknown network, or a mainnet is rejected before deployment transactions are sent.

### Local Hardhat deployment

Run a persistent local node and deploy from separate terminals:

```bash
# Terminal 1: repository root
npm run node

# Terminal 2: repository root
npm run deploy:local
```

### EVM testnet deployment

1. Copy `.env.example` to `.env`.
2. Set `SEPOLIA_RPC_URL` or `AMOY_RPC_URL` if using a custom RPC endpoint.
3. Set `DEPLOYER_PRIVATE_KEY` to a disposable wallet key used only for testnet deployment. Fund it with testnet gas from a faucet.
4. Run one supported deployment:

```bash
npm run deploy:sepolia
# or
npm run deploy:amoy
```

The script deploys all five contracts, configures cross-contract roles, prints every contract address, and updates `deployment.json` with the network, chain ID, deployer address, deployment time, and addresses. Copy the addresses into `frontend/.env.local`, set `NEXT_PUBLIC_CHAIN_ID` to the same chain ID, and restart the frontend. Configure `TESTNET_NAME` and `TESTNET_CHAIN_ID` in `backend/.env` as needed.

## Demo instructions

The polished judge walkthrough is at `http://localhost:3000/demo`. It runs only in development against local Hardhat chain 31337. It requires a fresh local deployment and `CAMPUSCRED_LOCAL_DEMO=true` in `frontend/.env.local`. The endpoint is hard-blocked in production and refuses nonlocal networks.

To prepare a fresh run:

```bash
# Terminal 1, root
npm run node

# Terminal 2, root
npm run deploy:local

# Terminal 3, frontend
cd frontend
npm run dev
```

After setting the local deployment addresses in `frontend/.env.local`, enable `CAMPUSCRED_LOCAL_DEMO=true` and restart Next.js. On the demo page, click **Run the full on-chain demo**. The walkthrough uses unlocked local Hardhat accounts to mint and deposit 10,000 MockUSDC, verify two students, request and disburse two loans, repay the first, confirm its reputation/limit increase, advance local chain time, default the second, and verify that another request is blocked. The page displays mined transaction hashes and block numbers; the final blocked request is a contract call and is correctly not presented as a mined transaction.

The walkthrough is one-shot per deployment. Restart the local Hardhat node and redeploy to replay it. No private key is loaded by the walkthrough.

## Tests and builds

From the repository root:

```bash
npm run compile
npm test
```

The Hardhat suite covers deposits and withdrawals, locked liquidity, loan limits and single active loans, approval/disbursement, repayment and overpayment, default/reputation effects, role restrictions, insufficient pool liquidity, duplicate disbursement, and callback reentrancy.

Check the frontend and API builds separately:

```bash
cd frontend && npm run build
cd ../backend && npm run typecheck
```

## Security and privacy principles

- **Test assets only:** `MockUSDC` is a demo token. Do not connect real funds or treat its balances as monetary value.
- **No secrets in browser code:** deployment keys stay out of frontend and backend env files. Keep `.env` and `.env.local` private.
- **Consent first:** the mock verification endpoint requires a prior registration with explicit consent. The registration email is validated transiently and discarded; verification tokens are not stored.
- **Minimal student data:** the API demo store retains wallet address, consent and mock verification state, and limited eligibility metadata. It is in-memory, not durable storage.
- **Role-limited actions:** contract verification, approval, disbursement, treasury fee collection, and reputation updates require configured roles.
- **Transfer safety:** contracts use OpenZeppelin `SafeERC20`, `ReentrancyGuard`, `Pausable`, and `AccessControl`, with amount/address checks and lifecycle state checks.
- **Local demo boundary:** the judge runner requires an explicit development flag and verifies chain ID 31337 before sending local transactions.

These controls are appropriate for an educational prototype, not a substitute for a professional audit or production controls.

## Judge Walkthrough & Evaluation

Judges can evaluate CampusCred either on the **live hosted demo** (https://defy-app-six.vercel.app/) using **Demo Wallet** or **MetaMask**, or locally against a Hardhat chain (`http://localhost:3000/demo`) to execute the full end-to-end on-chain lifecycle (liquidity deposit → student verification → loan disbursement → repayment & reputation boost → overdue/default restriction).

## Disclaimer

CampusCred is a hackathon/educational prototype that uses only local-chain or EVM testnet assets and MockUSDC. **No real money is involved.** It is not production-ready, does not provide financial advice, and must not be used for real lending, custody, or financial decisions.
