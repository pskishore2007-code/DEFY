"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ethers } from "ethers";
import { CreditCard, CheckCircle2, ArrowRight } from "lucide-react";
import { useWallet } from "@/context/WalletContext";
import { getStudentLoan, recordDemoTransaction, saveDemoLoan } from "@/lib/api";
import {
  CAMPUS_CRED_LOAN_ABI,
  CONTRACT_ADDRESSES,
  MOCK_USDC_ABI,
  formatUsdc,
  isDeployedAddress,
  parseUsdc,
  walletErrorMessage,
} from "@/lib/contracts";
import { LoanDetails } from "@/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function LoanRepayPage() {
  const { address, isConnected, connect, connectDemo, getSigner, isDemoMode, adjustDemoUsdc, usdcBalance } =
    useWallet();
  const [loan, setLoan] = useState<LoanDetails | null>(null);
  const [repayAmount, setRepayAmount] = useState<number>(0);
  const [approved, setApproved] = useState(false);
  const [busyStep, setBusyStep] = useState<"approve" | "repay" | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!address) return;
    getStudentLoan(address).then((res) => {
      setLoan(res.activeLoan);
      if (res.activeLoan) {
        setRepayAmount(res.activeLoan.outstandingBalance);
      }
    });
  }, [address]);

  const handleApprove = async () => {
    if (!loan || repayAmount <= 0) return;
    if (repayAmount > loan.outstandingBalance) { setErrMsg("Repayment cannot exceed the outstanding balance."); return; }
    if (!isDemoMode && repayAmount > usdcBalance) { setErrMsg("Insufficient MockUSDC balance for this repayment."); return; }
    setErrMsg(null);
    setBusyStep("approve");
    try {
      if (
        !isDemoMode &&
        isDeployedAddress(CONTRACT_ADDRESSES.mockUsdc) &&
        isDeployedAddress(CONTRACT_ADDRESSES.loan)
      ) {
        if (typeof window !== "undefined" && window.ethereum) {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const network = await provider.getNetwork();
          if (Number(network.chainId) !== Number(process.env.NEXT_PUBLIC_CHAIN_ID || 11155111)) throw new Error("Wrong network. Switch MetaMask to the configured CampusCred testnet.");
        }
        const signer = await getSigner();
        if (!signer) throw new Error("No MetaMask signer available.");
        const usdc = new ethers.Contract(CONTRACT_ADDRESSES.mockUsdc, MOCK_USDC_ABI, signer);
        const tx = await usdc.approve(CONTRACT_ADDRESSES.loan, parseUsdc(repayAmount));
        await tx.wait();
      } else if (!isDemoMode) {
        throw new Error("CampusCred contracts are not configured. No approval was sent.");
      }
      setApproved(true);
    } catch (err) {
      setErrMsg(walletErrorMessage(err));
    } finally {
      setBusyStep(null);
    }
  };

  const handleRepay = async () => {
    if (!address || !loan || repayAmount <= 0) return;
    if (repayAmount > loan.outstandingBalance) { setErrMsg("Repayment cannot exceed the outstanding balance."); return; }
    if (!isDemoMode && repayAmount > usdcBalance) { setErrMsg("Insufficient MockUSDC balance for this repayment."); return; }
    setErrMsg(null);
    setBusyStep("repay");
    try {
      let hash = "";
      if (!isDemoMode && isDeployedAddress(CONTRACT_ADDRESSES.loan)) {
        if (typeof window !== "undefined" && window.ethereum) {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const network = await provider.getNetwork();
          if (Number(network.chainId) !== Number(process.env.NEXT_PUBLIC_CHAIN_ID || 11155111)) throw new Error("Wrong network. Switch MetaMask to the configured CampusCred testnet.");
        }
        const signer = await getSigner();
        if (!signer) throw new Error("No MetaMask signer available.");
        const loanContract = new ethers.Contract(
          CONTRACT_ADDRESSES.loan,
          CAMPUS_CRED_LOAN_ABI,
          signer
        );
        const tx = await loanContract.repayLoan(BigInt(loan.loanId), parseUsdc(repayAmount));
        await tx.wait();
        hash = tx.hash;
      } else if (isDemoMode) {
        hash = `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("")}`;
        const newRepaid = Number((loan.amountRepaid + repayAmount).toFixed(2));
        const newOutstanding = Math.max(
          0,
          Number((loan.outstandingBalance - repayAmount).toFixed(2))
        );
        const updated: LoanDetails = {
          ...loan,
          amountRepaid: newRepaid,
          outstandingBalance: newOutstanding,
          status: newOutstanding <= 0 ? "COMPLETED" : loan.status,
        };
        saveDemoLoan(address, newOutstanding <= 0 ? null : updated);
        setLoan(updated);
        adjustDemoUsdc(-repayAmount);
        recordDemoTransaction({
          type: "REPAYMENT",
          walletAddress: address,
          amount: repayAmount,
          txHash: hash,
          status: "CONFIRMED",
          loanId: loan.loanId,
          note: newOutstanding <= 0 ? "Full loan repayment" : "Partial loan repayment",
        });
      } else {
        throw new Error("CampusCred loan contract is not configured. No repayment was sent.");
      }
      setTxHash(hash);
    } catch (err) {
      setErrMsg(walletErrorMessage(err));
    } finally {
      setBusyStep(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Repay Loan</h1>
        <p className="text-sm text-slate-400 mt-1">
          Approve MockUSDC spending and submit your repayment to unlock pool liquidity and boost
          your reputation score.
        </p>
      </div>

      {!isConnected ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-8 text-center space-y-4">
          <p className="text-sm text-slate-300">Connect your wallet to view and repay your loan.</p>
          <div className="flex justify-center gap-3">
            <button
              onClick={connect}
              className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950"
            >
              Connect MetaMask
            </button>
            <button
              onClick={connectDemo}
              className="rounded-lg border border-slate-700 bg-slate-800/70 px-5 py-2.5 text-sm font-medium text-slate-200"
            >
              Demo Wallet
            </button>
          </div>
        </div>
      ) : !loan ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-8 text-center space-y-3">
          <p className="text-sm text-slate-400">No active loan found for this wallet.</p>
          <Link
            href="/loan/request"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            Request a Loan <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white font-mono tabular-nums">
                Loan #{loan.loanId}
              </span>
              <StatusBadge status={loan.status} />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Repayment Amount (MockUSDC)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={loan.outstandingBalance}
                  step={1}
                  value={repayAmount}
                  onChange={(e) => {
                    setApproved(false);
                    setRepayAmount(
                      Math.min(loan.outstandingBalance, Math.max(0, Number(e.target.value)))
                    );
                  }}
                  className="flex-1 rounded-lg border border-slate-700/80 bg-slate-900 px-4 py-2.5 text-lg font-mono font-semibold tabular-nums text-white focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setApproved(false);
                    setRepayAmount(loan.outstandingBalance);
                  }}
                  className="rounded-lg border border-slate-700/80 bg-slate-800/80 px-3.5 py-2.5 text-xs font-semibold text-emerald-400 hover:bg-slate-800 transition"
                >
                  MAX
                </button>
              </div>
            </div>

            {errMsg && (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                {errMsg}
              </div>
            )}

            {txHash ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Repayment Confirmed
                </div>
                <div className="font-mono text-xs text-slate-300 break-all">Tx: {txHash}</div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleApprove}
                  disabled={busyStep !== null || approved || repayAmount <= 0}
                  className="flex-1 rounded-lg border border-slate-700/80 bg-slate-800/80 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition"
                >
                  {busyStep === "approve"
                    ? "Approving..."
                    : approved
                      ? "1. Approved ✓"
                      : "1. Approve MockUSDC"}
                </button>
                <button
                  onClick={handleRepay}
                  disabled={busyStep !== null || !approved || repayAmount <= 0}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
                >
                  <CreditCard className="h-4 w-4" />
                  {busyStep === "repay" ? "Repaying..." : "2. Repay Loan"}
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-3 text-sm tabular-nums shadow-sm">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 pb-1">
              Balance Breakdown
            </h2>
            <Row label="Principal" value={`${formatUsdc(loan.principal)} USDC`} />
            <Row label="Interest" value={`${formatUsdc(loan.interestAmount)} USDC`} />
            <Row label="Protocol Fee" value={`${formatUsdc(loan.protocolFee)} USDC`} />
            <Row label="Already Repaid" value={`-${formatUsdc(loan.amountRepaid)} USDC`} />
            <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between font-semibold text-white">
              <span>Outstanding</span>
              <span className="font-mono text-emerald-400">
                {formatUsdc(loan.outstandingBalance)} USDC
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-slate-300">
      <span className="text-slate-400">{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}
