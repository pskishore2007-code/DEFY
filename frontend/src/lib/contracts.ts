import { ethers } from "ethers";

export const USDC_DECIMALS = 6;

export const CONTRACT_ADDRESSES = {
  mockUsdc: process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS || "0x0000000000000000000000000000000000000000",
  pool: process.env.NEXT_PUBLIC_CAMPUSCRED_POOL_ADDRESS || process.env.NEXT_PUBLIC_POOL_ADDRESS || "0x0000000000000000000000000000000000000000",
  loan: process.env.NEXT_PUBLIC_CAMPUSCRED_LOAN_ADDRESS || process.env.NEXT_PUBLIC_LOAN_ADDRESS || "0x0000000000000000000000000000000000000000",
  reputation: process.env.NEXT_PUBLIC_CAMPUSCRED_REPUTATION_ADDRESS || process.env.NEXT_PUBLIC_REPUTATION_ADDRESS || "0x0000000000000000000000000000000000000000",
  treasury: process.env.NEXT_PUBLIC_CAMPUSCRED_TREASURY_ADDRESS || process.env.NEXT_PUBLIC_TREASURY_ADDRESS || "0x0000000000000000000000000000000000000000",
} as const;

export interface TestnetNetwork {
  chainId: number;
  chainIdHex: string;
  name: string;
  shortName: string;
  rpcUrl: string;
  explorerUrl: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

export const SUPPORTED_TESTNETS: Record<number, TestnetNetwork> = {
  11155111: {
    chainId: 11155111,
    chainIdHex: "0xaa36a7",
    name: "Ethereum Sepolia Testnet",
    shortName: "Sepolia",
    rpcUrl: "https://rpc.sepolia.org",
    explorerUrl: "https://sepolia.etherscan.io",
    nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
  },
  80002: {
    chainId: 80002,
    chainIdHex: "0x13882",
    name: "Polygon Amoy Testnet",
    shortName: "Amoy",
    rpcUrl: "https://rpc-amoy.polygon.technology",
    explorerUrl: "https://amoy.polygonscan.com",
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
  },
  31337: {
    chainId: 31337,
    chainIdHex: "0x7a69",
    name: "Hardhat Local Testnet",
    shortName: "Hardhat",
    rpcUrl: "http://127.0.0.1:8545",
    explorerUrl: "",
    nativeCurrency: { name: "Test ETH", symbol: "ETH", decimals: 18 },
  },
};

export const DEFAULT_CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || 11155111);

export const MOCK_USDC_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function faucet(uint256 amount) external",
];

export const CAMPUS_CRED_POOL_ABI = [
  "function deposit(uint256 amount) external",
  "function withdraw(uint256 amount) external",
  "function totalSupplied() view returns (uint256)",
  "function availableLiquidity() view returns (uint256)",
  "function totalLocked() view returns (uint256)",
  "function lenderBalances(address lender) view returns (uint256)",
  "event LiquidityDeposited(address indexed lender, uint256 amount)",
  "event LiquidityWithdrawn(address indexed lender, uint256 amount)",
];

export const CAMPUS_CRED_LOAN_READ_ABI = [
  "function getLoan(uint256 loanId) view returns (tuple(uint256 id,address borrower,uint256 principal,uint256 interestAmount,uint256 feeAmount,uint256 totalRepaid,uint256 startTime,uint256 dueDate,uint256 graceEndDate,uint8 status))",
  "event LoanRequested(uint256 indexed loanId,address indexed borrower,uint256 amount)",
  "event LoanDisbursed(uint256 indexed loanId,address indexed borrower,uint256 amount)",
  "event LoanCompleted(uint256 indexed loanId,address indexed borrower)",
  "event LoanOverdue(uint256 indexed loanId,address indexed borrower)",
  "event LoanDefaulted(uint256 indexed loanId,address indexed borrower)",
  "event RepaymentMade(uint256 indexed loanId,address indexed borrower,uint256 amount)",
];

export const CAMPUS_CRED_TREASURY_ABI = [
  "function totalFeesCollected() view returns (uint256)",
];

export const CAMPUS_CRED_LOAN_ABI = [
  "function requestLoan(uint256 amount) external returns (uint256)",
  "function repayLoan(uint256 loanId, uint256 amount) external",
  "function getLoan(uint256 loanId) view returns (address borrower, uint256 principal, uint256 interest, uint256 fee, uint256 amountRepaid, uint256 dueDate, uint8 status)",
  "function getActiveLoan(address borrower) view returns (uint256)",
  "function getOutstandingBalance(uint256 loanId) view returns (uint256)",
  "event LoanRequested(uint256 indexed loanId, address indexed borrower, uint256 amount)",
  "event LoanApproved(uint256 indexed loanId, uint256 approvedAmount)",
  "event LoanDisbursed(uint256 indexed loanId, address indexed borrower, uint256 amount)",
  "event RepaymentMade(uint256 indexed loanId, address indexed borrower, uint256 amount)",
  "event LoanCompleted(uint256 indexed loanId, address indexed borrower)",
  "event LoanDefaulted(uint256 indexed loanId, address indexed borrower)",
];

export const CAMPUS_CRED_REPUTATION_ABI = [
  "function getScore(address borrower) view returns (uint256)",
  "function getBorrowingLimit(address borrower) view returns (uint256)",
  "function isDefaulted(address borrower) view returns (bool)",
  "event ReputationUpdated(address indexed borrower, int256 change, uint256 newScore)",
];

export function isDeployedAddress(addr: string): boolean {
  return Boolean(addr && addr !== ethers.ZeroAddress && ethers.isAddress(addr));
}

export function formatUsdc(raw: bigint | string | number, decimals = USDC_DECIMALS): string {
  try {
    if (typeof raw === "number") {
      return raw.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    const formatted = Number(ethers.formatUnits(raw, decimals));
    return formatted.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  } catch {
    return "0.00";
  }
}

export function parseUsdc(amount: string | number, decimals = USDC_DECIMALS): bigint {
  const clean = typeof amount === "number" ? amount.toFixed(decimals) : amount.trim();
  return ethers.parseUnits(clean || "0", decimals);
}

export function walletErrorMessage(error: unknown): string {
  const e = error as { code?: number | string; shortMessage?: string; reason?: string; message?: string };
  if (e?.code === 4001 || e?.code === "ACTION_REJECTED") return "Transaction rejected in MetaMask. No transaction was sent.";
  const message = e?.shortMessage || e?.reason || e?.message || "Transaction failed.";
  if (/insufficient funds|transfer amount exceeds balance|ERC20: transfer amount exceeds balance/i.test(message)) return "Insufficient testnet balance. Check your MockUSDC balance and native testnet gas.";
  if (/chain|network|wrong network/i.test(message)) return "Wrong network. Switch MetaMask to the configured CampusCred testnet and try again.";
  return message;
}

export function shortenAddress(address?: string | null): string {
  if (!address) return "";
  if (address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function getExplorerTxUrl(chainId: number | null, txHash: string): string | null {
  if (!chainId || !txHash) return null;
  const net = SUPPORTED_TESTNETS[chainId];
  if (!net || !net.explorerUrl) return null;
  return `${net.explorerUrl}/tx/${txHash}`;
}
