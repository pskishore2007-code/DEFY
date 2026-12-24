import {
  EligibilityResponse,
  PoolSummary,
  ProtocolTransaction,
  StudentLoanResponse,
} from "@/types";
import { ethers } from "ethers";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

// In-memory + localStorage demo state fallback so the UI works seamlessly even if backend is offline
const DEMO_STORAGE_KEY = "campuscred_demo_state_v1";

interface DemoState {
  verifiedWallets: Record<string, { email: string; verificationHash: string }>;
  loans: Record<string, StudentLoanResponse["activeLoan"]>;
  pool: PoolSummary;
  transactions: ProtocolTransaction[];
}

function getInitialDemoState(): DemoState {
  const now = Date.now();
  const in24Days = new Date(now + 24 * 86400 * 1000).toISOString();
  const in31Days = new Date(now + 31 * 86400 * 1000).toISOString();
  const sixDaysAgo = new Date(now - 6 * 86400 * 1000).toISOString();

  return {
    verifiedWallets: {},
    loans: {
      "0x70997970C51812dc3A010C7d01b50e0d17dc79C8": {
        loanId: "1042",
        borrower: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        principal: 350,
        interestAmount: 7,
        protocolFee: 3.5,
        totalDue: 360.5,
        amountRepaid: 100,
        outstandingBalance: 260.5,
        status: "ACTIVE",
        createdAt: sixDaysAgo,
        dueDate: in24Days,
        graceEndsAt: in31Days,
        txHash: "0x9b4f21c8e7a04d1f3a6b5c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f",
      },
    },
    pool: {
      totalSupplied: 25000,
      availableLiquidity: 18450,
      lockedLiquidity: 6550,
      totalRepaid: 14200,
      activeLoansCount: 16,
      utilizationRate: 26.2,
      estimatedApy: 4.5,
      sponsorSubsidyPool: 2500,
      poolStatus: "ACTIVE",
      source: "demo",
    },
    transactions: [
      {
        id: "tx-1",
        type: "DEPOSIT",
        walletAddress: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
        amount: 10000,
        txHash: "0x4a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b",
        timestamp: new Date(now - 2 * 86400 * 1000).toISOString(),
        status: "CONFIRMED",
        note: "Sponsor liquidity deposit",
      },
      {
        id: "tx-2",
        type: "DISBURSEMENT",
        walletAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        amount: 350,
        txHash: "0x9b4f21c8e7a04d1f3a6b5c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f",
        timestamp: sixDaysAgo,
        status: "CONFIRMED",
        loanId: "1042",
        note: "Emergency tuition & books loan",
      },
      {
        id: "tx-3",
        type: "REPAYMENT",
        walletAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        amount: 100,
        txHash: "0x1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d",
        timestamp: new Date(now - 1 * 86400 * 1000).toISOString(),
        status: "CONFIRMED",
        loanId: "1042",
        note: "Partial repayment",
      },
      {
        id: "tx-4",
        type: "REPAYMENT",
        walletAddress: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
        amount: 515,
        txHash: "0x5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f",
        timestamp: new Date(now - 4 * 86400 * 1000).toISOString(),
        status: "CONFIRMED",
        loanId: "1038",
        note: "Full loan repayment + reputation boost",
      },
      {
        id: "tx-5",
        type: "DEFAULT",
        walletAddress: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
        amount: 250,
        txHash: "0x8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a",
        timestamp: new Date(now - 9 * 86400 * 1000).toISOString(),
        status: "DEFAULTED",
        loanId: "1019",
        note: "Grace period expired — borrowing restricted",
      },
    ],
  };
}

function loadDemoState(): DemoState {
  if (typeof window === "undefined") return getInitialDemoState();
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const initial = getInitialDemoState();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as DemoState;
  } catch {
    return getInitialDemoState();
  }
}

function saveDemoState(state: DemoState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function recordDemoTransaction(tx: Omit<ProtocolTransaction, "id" | "timestamp">) {
  const state = loadDemoState();
  const newTx: ProtocolTransaction = {
    ...tx,
    id: `tx-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
  state.transactions = [newTx, ...state.transactions];
  if (tx.type === "DEPOSIT") {
    state.pool.totalSupplied += tx.amount;
    state.pool.availableLiquidity += tx.amount;
  } else if (tx.type === "WITHDRAW") {
    state.pool.totalSupplied = Math.max(0, state.pool.totalSupplied - tx.amount);
    state.pool.availableLiquidity = Math.max(0, state.pool.availableLiquidity - tx.amount);
  } else if (tx.type === "DISBURSEMENT") {
    state.pool.availableLiquidity = Math.max(0, state.pool.availableLiquidity - tx.amount);
    state.pool.lockedLiquidity += tx.amount;
    state.pool.activeLoansCount += 1;
  } else if (tx.type === "REPAYMENT") {
    state.pool.availableLiquidity += tx.amount;
    state.pool.lockedLiquidity = Math.max(0, state.pool.lockedLiquidity - tx.amount);
    state.pool.totalRepaid += tx.amount;
  }
  state.pool.utilizationRate =
    state.pool.totalSupplied > 0
      ? Number(((state.pool.lockedLiquidity / state.pool.totalSupplied) * 100).toFixed(1))
      : 0;
  saveDemoState(state);
}

async function fetchJson<T>(path: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || errBody.message || `HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    await fetchJson("/api/health");
    return true;
  } catch {
    return false;
  }
}

export async function registerStudent(payload: {
  walletAddress: string;
  collegeEmail: string;
  consentAccepted: boolean;
}): Promise<{ ok: boolean; message: string; source: "api" | "demo" }> {
  try {
    const data = await fetchJson<{ message?: string }>("/api/students/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return { ok: true, message: data.message || "Registration recorded off-chain.", source: "api" };
  } catch {
    if (!payload.consentAccepted) {
      throw new Error("Consent must be accepted before off-chain verification.");
    }
    if (!payload.collegeEmail.includes("@")) {
      throw new Error("Please enter a valid college email address.");
    }
    const state = loadDemoState();
    state.verifiedWallets[payload.walletAddress] = {
      email: payload.collegeEmail,
      verificationHash: "",
    };
    saveDemoState(state);
    return {
      ok: true,
      message: "Off-chain registration saved in demo mode. Proceed to verification.",
      source: "demo",
    };
  }
}

export async function verifyStudent(payload: {
  walletAddress: string;
  verificationType: string;
  verificationToken: string;
}): Promise<{ verified: boolean; verificationHash: string; source: "api" | "demo" }> {
  try {
    const data = await fetchJson<{ verified?: boolean; verificationHash: string }>(
      "/api/students/verify",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    return {
      verified: data.verified ?? true,
      verificationHash: data.verificationHash,
      source: "api",
    };
  } catch {
    const verificationHash = ethers.keccak256(
      ethers.toUtf8Bytes(`${payload.walletAddress.toLowerCase()}:${payload.verificationToken}:campuscred`)
    );
    const state = loadDemoState();
    const existing = state.verifiedWallets[payload.walletAddress] || { email: "student@university.edu" };
    state.verifiedWallets[payload.walletAddress] = {
      ...existing,
      verificationHash,
    };
    saveDemoState(state);
    return { verified: true, verificationHash, source: "demo" };
  }
}

export async function checkLoanEligibility(payload: {
  walletAddress: string;
  requestedAmountUsdc: number;
  verificationHash: string;
}): Promise<EligibilityResponse> {
  try {
    const weiAmount = ethers.parseUnits(payload.requestedAmountUsdc.toString(), 6).toString();
    const data = await fetchJson<Partial<EligibilityResponse>>("/api/loans/eligibility", {
      method: "POST",
      body: JSON.stringify({
        walletAddress: payload.walletAddress,
        requestedAmount: weiAmount,
        verificationHash: payload.verificationHash,
      }),
    });
    const interest = Number((payload.requestedAmountUsdc * 0.02).toFixed(2));
    const fee = Number((payload.requestedAmountUsdc * 0.01).toFixed(2));
    return {
      eligible: data.eligible ?? true,
      reason: data.reason || "Eligible for testnet loan disbursement.",
      maxAllowedAmount: data.maxAllowedAmount ?? 500,
      requestedAmount: payload.requestedAmountUsdc,
      interestRateBps: data.interestRateBps ?? 200,
      protocolFeeBps: data.protocolFeeBps ?? 100,
      durationDays: data.durationDays ?? 30,
      gracePeriodDays: data.gracePeriodDays ?? 7,
      estimatedInterest: data.estimatedInterest ?? interest,
      estimatedFee: data.estimatedFee ?? fee,
      estimatedTotalDue: data.estimatedTotalDue ?? Number((payload.requestedAmountUsdc + interest + fee).toFixed(2)),
      verificationHash: payload.verificationHash,
      source: "api",
    };
  } catch {
    const state = loadDemoState();
    const verified = Boolean(state.verifiedWallets[payload.walletAddress]?.verificationHash || payload.verificationHash);
    const hasActiveLoan = Boolean(
      state.loans[payload.walletAddress] &&
        ["ACTIVE", "OVERDUE", "DISBURSED"].includes(state.loans[payload.walletAddress]!.status)
    );
    const maxLimit = 500;
    const interest = Number((payload.requestedAmountUsdc * 0.02).toFixed(2));
    const fee = Number((payload.requestedAmountUsdc * 0.01).toFixed(2));

    let eligible = true;
    let reason = "All off-chain eligibility & limit checks passed.";

    if (!verified) {
      eligible = false;
      reason = "Student identity is not verified yet. Complete /verify first.";
    } else if (hasActiveLoan) {
      eligible = false;
      reason = "Maximum 1 active loan per student. Repay existing loan first.";
    } else if (payload.requestedAmountUsdc <= 0 || payload.requestedAmountUsdc > maxLimit) {
      eligible = false;
      reason = `Requested amount must be between 1 and ${maxLimit} USDC.`;
    }

    return {
      eligible,
      reason,
      maxAllowedAmount: maxLimit,
      requestedAmount: payload.requestedAmountUsdc,
      interestRateBps: 200,
      protocolFeeBps: 100,
      durationDays: 30,
      gracePeriodDays: 7,
      estimatedInterest: interest,
      estimatedFee: fee,
      estimatedTotalDue: Number((payload.requestedAmountUsdc + interest + fee).toFixed(2)),
      verificationHash: payload.verificationHash || ethers.ZeroHash,
      source: "demo",
    };
  }
}

export async function getStudentLoan(walletAddress: string): Promise<StudentLoanResponse> {
  try {
    const data = await fetchJson<StudentLoanResponse>(`/api/loans/${walletAddress}`);
    return { ...data, source: "api" };
  } catch {
    const state = loadDemoState();
    const verifiedEntry = state.verifiedWallets[walletAddress];
    const activeLoan = state.loans[walletAddress] || null;
    return {
      student: {
        walletAddress,
        collegeEmail: verifiedEntry?.email,
        isVerified: Boolean(verifiedEntry?.verificationHash),
        verificationHash: verifiedEntry?.verificationHash,
        consentAccepted: Boolean(verifiedEntry),
        reputationScore: activeLoan ? 740 : 700,
        borrowingLimit: 500,
        completedLoans: activeLoan ? 0 : 1,
        defaultedLoans: 0,
        isRestricted: false,
      },
      activeLoan,
      source: "demo",
    };
  }
}

export function saveDemoLoan(walletAddress: string, loan: StudentLoanResponse["activeLoan"]) {
  const state = loadDemoState();
  if (loan) {
    state.loans[walletAddress] = loan;
  } else {
    delete state.loans[walletAddress];
  }
  saveDemoState(state);
}

export async function getPoolSummary(): Promise<PoolSummary> {
  try {
    const data = await fetchJson<PoolSummary>("/api/pool/summary");
    return { ...data, source: "api" };
  } catch {
    return loadDemoState().pool;
  }
}

export async function getTransactions(): Promise<{ transactions: ProtocolTransaction[]; source: "api" | "demo" }> {
  try {
    const data = await fetchJson<{ transactions?: ProtocolTransaction[] } | ProtocolTransaction[]>(
      "/api/transactions"
    );
    const list = Array.isArray(data) ? data : data.transactions || [];
    return { transactions: list, source: "api" };
  } catch {
    return { transactions: loadDemoState().transactions, source: "demo" };
  }
}
