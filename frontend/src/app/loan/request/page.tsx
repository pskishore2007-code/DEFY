"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ethers } from "ethers";
import { HandCoins, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import { useWallet } from "@/context/WalletContext";
import {
  checkLoanEligibility,
  getStudentLoan,
  recordDemoTransaction,
  saveDemoLoan,
} from "@/lib/api";
import {
  CAMPUS_CRED_LOAN_ABI,
  CONTRACT_ADDRESSES,
  formatUsdc,
  isDeployedAddress,
  parseUsdc,
  walletErrorMessage,
} from "@/lib/contracts";
import { EligibilityResponse, StudentLoanResponse } from "@/types";

export default function LoanRequestPage() {
  const { address, isConnected, connect, connectDemo, getSigner, isDemoMode, adjustDemoUsdc } =
    useWallet();
  const [studentData, setStudentData] = useState<StudentLoanResponse | null>(null);
  const [amount, setAmount] = useState<number>(250);
  const [eligibility, setEligibility] = useState<EligibilityResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!address) return;
    getStudentLoan(address).then((res) => {
      setStudentData(res);
      if (res.student.borrowingLimit > 0 && amount > res.student.borrowingLimit) {
        setAmount(res.student.borrowingLimit);
      }
    });
  }, [address, amount]);

  const limit = studentData?.student.borrowingLimit ?? 500;
    const estInterest = Number((amount * 0.05).toFixed(2));
  const estFee = Number((amount * 0.01).toFixed(2));
  const estTotal = Number((amount + estInterest + estFee).toFixed(2));

  const handleCheckEligibility = async () => {
    if (!address) return;
    setErrMsg(null);
    setChecking(true);
    try {
      const res = await checkLoanEligibility({
        walletAddress: address,
        requestedAmountUsdc: amount,
        verificationHash: studentData?.student.verificationHash || "",
      });
      setEligibility(res);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Eligibility check failed.");
    } finally {
      setChecking(false);
    }
  };

  const handleSubmitLoan = async () => {
    if (!address) return;
    if (!eligibility?.eligible) {
      setErrMsg("Check eligibility and confirm the request is approved before submitting.");
      return;
    }
    setErrMsg(null);
    setSubmitting(true);
    try {
      let hash = "";
      const vHash =
        eligibility?.verificationHash ||
        studentData?.student.verificationHash ||
        ethers.keccak256(ethers.toUtf8Bytes(address));

      if (!isDemoMode && isDeployedAddress(CONTRACT_ADDRESSES.loan)) {
        if (typeof window !== "undefined" && window.ethereum) {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const network = await provider.getNetwork();
          if (Number(network.chainId) !== Number(process.env.NEXT_PUBLIC_CHAIN_ID || 11155111)) {
            throw new Error("Wrong network. Switch MetaMask to the configured CampusCred testnet.");
          }
        }
        const signer = await getSigner();
        if (!signer) throw new Error("No MetaMask signer available.");
        const loanContract = new ethers.Contract(
          CONTRACT_ADDRESSES.loan,
          CAMPUS_CRED_LOAN_ABI,
          signer
        );
        const tx = await loanContract.requestLoan(parseUsdc(amount));
        await tx.wait();
        hash = tx.hash;
      } else if (isDemoMode) {
        hash = `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("")}`;
        const now = Date.now();
        saveDemoLoan(address, {
          loanId: String(Math.floor(1050 + Math.random() * 900)),
          borrower: address,
          principal: amount,
          interestAmount: estInterest,
          protocolFee: estFee,
          totalDue: estTotal,
          amountRepaid: 0,
          outstandingBalance: estTotal,
          status: "REQUESTED",
          createdAt: new Date(now).toISOString(),
          dueDate: new Date(now + 30 * 86400 * 1000).toISOString(),
          graceEndsAt: new Date(now + 37 * 86400 * 1000).toISOString(),
          txHash: hash,
        });
        recordDemoTransaction({
          type: "DISBURSEMENT",
          walletAddress: address,
          amount,
          txHash: hash,
          status: "PENDING",
          note: "Loan request submitted for protocol approval",
        });
      } else {
        throw new Error("CampusCred loan contract is not configured. No testnet request was sent.");
      }
      setTxHash(hash);
    } catch (err) {
      setErrMsg(walletErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Request Emergency Loan
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure your MockUSDC loan amount, preview fixed testnet terms, and submit via MetaMask.
        </p>
      </div>

      {!isConnected ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-8 text-center space-y-4">
          <p className="text-sm text-slate-300">Connect your wallet to request a testnet loan.</p>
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
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-6 shadow-sm">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-200">
                  Loan Amount (MockUSDC)
                </label>
                <span className="text-xs text-slate-400 tabular-nums">
                  Cap: {formatUsdc(limit)} USDC
                </span>
              </div>
              <div className="flex items-center gap-4">
                <input
                  type="number"
                  min={10}
                  max={limit}
                  step={10}
                  value={amount}
                  onChange={(e) => setAmount(Math.min(limit, Math.max(10, Number(e.target.value))))}
                  className="w-32 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-2 text-lg font-mono font-semibold tabular-nums text-white focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="range"
                  min={10}
                  max={limit}
                  step={10}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="flex-1"
                />
              </div>
            </div>

            {errMsg && (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                {errMsg}
              </div>
            )}

            {eligibility && (
              <div
                className={`rounded-lg border p-4 text-xs space-y-1 ${
                  eligibility.eligible
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-200"
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  {eligibility.eligible ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                  )}
                  {eligibility.eligible ? "Eligibility Approved" : "Not Eligible"}
                </div>
                <p>{eligibility.reason}</p>
                {!eligibility.eligible && (
                  <Link href="/verify" className="inline-block underline text-amber-300 pt-1">
                    Go to Verification →
                  </Link>
                )}
              </div>
            )}

            {txHash ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2">
                <div className="text-sm font-semibold text-emerald-300">
                  Loan Request Submitted
                </div>
                <div className="font-mono text-xs text-slate-300 break-all">Tx: {txHash}</div>
                <Link
                  href="/student"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  Check approval status <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleCheckEligibility}
                  disabled={checking}
                  className="flex-1 rounded-lg border border-slate-700/80 bg-slate-800/80 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition"
                >
                  {checking ? "Checking..." : "1. Check Eligibility"}
                </button>
                <button
                  onClick={handleSubmitLoan}
                  disabled={submitting || !eligibility?.eligible}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
                >
                  <HandCoins className="h-4 w-4" />
                  {submitting ? "Submitting..." : "2. Submit with MetaMask"}
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-4 shadow-sm">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Loan Terms Preview
            </h2>
            <div className="space-y-3 text-sm tabular-nums">
              <TermRow label="Principal" value={`${formatUsdc(amount)} USDC`} />
              <TermRow label="Fixed Interest (5%)" value={`${formatUsdc(estInterest)} USDC`} />
              <TermRow label="Protocol Fee (1%)" value={`${formatUsdc(estFee)} USDC`} />
              <TermRow label="Duration" value="30 Days" />
              <TermRow label="Grace Period" value="7 Days" />
              <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between font-semibold text-white">
                <span>Total Repayment</span>
                <span className="font-mono text-emerald-400">{formatUsdc(estTotal)} USDC</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TermRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-slate-300">
      <span className="text-slate-400">{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}
