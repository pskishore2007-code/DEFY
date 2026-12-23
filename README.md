# CampusCred

### A responsible DeFi credit protocol for verified students

CampusCred is a student-focused DeFi microloan protocol designed to provide small, transparent emergency loans for verified college students. It combines stablecoin lending pools, consent-based verification, smart contracts, and on-chain repayment reputation.

See the complete implementation specification in [CampusCred-Architecture.md](CampusCred-Architecture.md).

> **Project status:** Hackathon concept and architecture prototype. The first implementation will use testnet assets only and must not be used with real funds.

## Problem

College students may urgently need money for examination fees, transport, food, or study materials. Many students do not have a salary, credit history, or crypto assets to use as collateral. Traditional loans may involve paperwork, income proof, delays, and high interest. Existing DeFi lending products generally serve users who already own crypto collateral.

CampusCred addresses this gap with controlled, small-value loans based on student verification, repayment ability, sponsor liquidity, and responsible borrowing limits.

## Solution

CampusCred provides a transparent loan lifecycle:

1. A student completes identity and college verification.
2. The student connects a wallet and requests a small loan.
3. An off-chain risk service checks consented eligibility information.
4. The protocol applies the student’s borrowing limit and protection rules.
5. A smart contract releases testnet stablecoins from the lending pool.
6. Repayments, interest, and loan status are recorded on-chain.
7. Successful repayment improves the student’s on-chain reputation and future limit.

The initial product is designed for verified undergraduate and postgraduate students aged 18–25.

## Architecture

```mermaid
flowchart LR
    Student[Student Web App] --> Wallet[Wallet Connection]
    Student --> Verify[Verification Service]
    Verify --> Consent[Consent and Eligibility Check]
    Consent --> Risk[Loan Limit Engine]
    Wallet --> Contract[CampusCred Smart Contracts]
    Risk --> Contract
    Sponsor[Sponsor or Lender] --> Pool[Stablecoin Lending Pool]
    Pool --> Contract
    Contract -->|Loan disbursement| Student
    Student -->|Repayment| Contract
    Contract --> Reputation[On-chain Repayment Reputation]
    Contract --> Dashboard[Lender and Admin Dashboard]
```

### System components

| Component | Responsibility |
|---|---|
| Student web app | Loan requests, repayment status, and wallet interaction |
| Wallet layer | User-controlled signing and stablecoin transactions |
| Verification service | Consent-based student and eligibility verification; sensitive data stays off-chain |
| Loan limit engine | Applies first-loan limits, repayment history, and protection rules |
| Lending pool | Holds testnet stablecoins supplied by sponsors or lenders |
| Smart contracts | Enforce loan terms, disbursement, repayment, fees, and status changes |
| Reputation module | Records successful and missed repayments on-chain |
| Lender dashboard | Shows pool balance, active loans, repayments, and returns |

## Loan lifecycle

```text
Register and verify
        ↓
Connect wallet
        ↓
Request a small loan
        ↓
Check consent and borrowing limit
        ↓
Approve through smart contract
        ↓
Disburse testnet stablecoin
        ↓
Repay in agreed installments
        ↓
Update on-chain reputation
```

### Default handling

CampusCred uses several safeguards rather than relying only on a credit score:

- Small first-loan limits
- Grace period and automated reminders
- Optional guarantor or sponsor protection
- Reduced borrowing limits after missed repayment
- Temporary blocking of new loans after default
- Transparent lender and pool status

CampusCred does not store passports, Aadhaar details, bank statements, or private documents on-chain.

## DeFi design

- **Stablecoin lending pool:** Sponsors or lenders provide liquidity.
- **Smart-contract escrow:** Loan funds and repayments follow predefined rules.
- **Programmable repayment:** Interest, fees, and repayment schedules are calculated automatically.
- **On-chain reputation:** Successful repayment creates a portable lending history.
- **Transparent accounting:** Pool balances, loan states, and repayments are auditable on-chain.

## MVP scope

The hackathon prototype will demonstrate:

- Student registration with mock college verification
- Wallet connection
- Testnet stablecoin lending pool
- Loan request and approval flow
- Smart-contract disbursement
- Repayment recording
- On-chain reputation update
- Borrowing-limit update after repayment
- Lender or sponsor dashboard
- Missed-payment handling

## Suggested technology stack

- **Frontend:** Next.js, React, and Tailwind CSS
- **Smart contracts:** Solidity and OpenZeppelin libraries
- **Blockchain:** EVM-compatible testnet
- **Payments:** Testnet USDC or an equivalent test token
- **Wallet:** MetaMask or WalletConnect
- **Backend:** Node.js API for consent-based verification and application data
- **Database:** PostgreSQL or a lightweight document database for off-chain records
- **Testing:** Hardhat or Foundry, plus contract unit tests

## Security and privacy principles

1. Use testnet tokens only during development and demonstration.
2. Never commit private keys, seed phrases, passwords, or API credentials.
3. Keep sensitive identity and financial information off-chain.
4. Request explicit user consent before any verification or financial-data access.
5. Validate loan amounts, repayment dates, interest, and access permissions in the contracts.
6. Use reentrancy protection, pause controls, safe token transfers, and role-based permissions.
7. Test default, duplicate repayment, insufficient liquidity, and invalid-request scenarios.
8. Clearly disclose that the prototype is not a live lending service.

## Repository structure

```text
campuscred/
├── README.md
├── contracts/              # Solidity smart contracts
├── frontend/               # Student and lender web application
├── backend/                # Off-chain verification and application API
├── test/                   # Contract and application tests
├── docs/                   # Architecture and product documentation
└── .env.example            # Safe environment-variable template
```

## Local development plan

The implementation will be added in stages:

1. Define and test the loan and lending-pool contracts locally.
2. Deploy contracts to an EVM testnet.
3. Add wallet connection and student loan-request screens.
4. Connect the frontend to contract events and transaction status.
5. Add a mock verification service that stores no sensitive data on-chain.
6. Add repayment, reputation, and lender dashboard flows.
7. Run security and edge-case tests before the demo.

## Team contribution areas

- Smart-contract development
- Frontend and wallet integration
- Backend verification flow
- Product design and user experience
- Security testing and documentation

## Disclaimer

CampusCred is an educational hackathon prototype. It does not provide financial advice, issue real loans, custody real funds, or guarantee repayment. Any future production deployment would require professional security audits, legal review, regulatory compliance, and responsible lending controls.

## License

This project will be released under the **MIT License** unless the team chooses another license before implementation.
