"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  HandCoins,
  CreditCard,
  Award,
  AlertCircle,
  ArrowRight,
  Wallet,
  Droplets,
} from "lucide-react";
import { useWallet } from "@/context/WalletContext";
import { getStudentLoan } from "@/lib/api";
import { formatUsdc } from "@/lib/contracts";
import { StudentLoanResponse } from "@/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function StudentDashboardPage() {
  const { address, isConnected, connect, connectDemo, mintFaucet, usdcBalance } = useWallet();
  const [data, setData] = useState<StudentLoanResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!address) {
      setData(null);
      return;
    }
    setLoading(true);
    getStudentLoan(address)
      .then(setData)
      .finally(() => setLoading(false));
  }, [address]);

  if (!isConnected) {
    return (
      <div className="rounded-2xl border border-slate-800/80 bg-[#0D1320] p-10 text-center max-w-xl mx-auto mt-8 space-y-4 shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/25">
          <Wallet className="h-6 w-6 text-emerald-400" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Student Dashboard</h1>
        <p className="text-sm text-slate-400 leading-relaxed">
          Connect your MetaMask wallet (or use the Demo Wallet) to view your verification status,
          borrowing limit, on-chain reputation score, and active loan.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={connect}
            className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
          >
            Connect MetaMask
          </button>
          <button
            onClick={connectDemo}
            className="rounded-lg border border-slate-700 bg-slate-800/70 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition"
          >
            Use Demo Wallet
          </button>
        </div>
      </div>
    );
  }

  const student = data?.student;
  const loan = data?.activeLoan;
  const repScore = student?.reputationScore ?? 700;
  const repPercent = Math.min(100, Math.max(0, ((repScore - 300) / 550) * 100));
  const repTier = repScore >= 750 ? "Prime Standing" : repScore >= 650 ? "Good Standing" : "Building";
  const repaidPercent =
    loan && loan.totalDue > 0
      ? Math.min(100, Math.round((loan.amountRepaid / loan.totalDue) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Student Hub</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your off-chain verification, borrowing limit, and active testnet loan.
          </p>
        </div>
        <span className="rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1 text-xs text-slate-400">
          Source:{" "}
          <strong className="text-emerald-400 uppercase font-mono">
            {data?.source || "demo"}
          </strong>
        </span>
      </div>

      {/* Verification Banner */}
      {!loading && student && !student.isVerified && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-amber-200">
                Student Verification Required
              </div>
              <div className="text-xs text-amber-300/80">
                Complete consent-based college email verification to unlock your 500 USDC limit.
              </div>
            </div>
          </div>
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 transition"
          >
            Verify Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Top Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Borrowing Limit</span>
            <ShieldCheck
              className={`h-4 w-4 ${student?.isVerified ? "text-emerald-400" : "text-slate-500"}`}
            />
          </div>
          <div className="text-3xl font-semibold font-mono tabular-nums text-white">
            {formatUsdc(student?.borrowingLimit ?? 500)}{" "}
            <span className="text-sm font-normal text-slate-400">USDC</span>
          </div>
          <div className="text-xs text-slate-500">
            {student?.isVerified ? "Verified student tier" : "Pending college verification"}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>On-Chain Reputation</span>
            <Award className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold font-mono tabular-nums text-white">
                {repScore}
              </span>
              <span className="text-xs text-slate-500 font-mono">/ 850</span>
            </div>
            <span className="text-[11px] font-medium text-emerald-400">{repTier}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all"
              style={{ width: `${repPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Wallet MockUSDC</span>
            <Droplets className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-semibold font-mono tabular-nums text-white">
            {formatUsdc(usdcBalance)}{" "}
            <span className="text-sm font-normal text-slate-400">USDC</span>
          </div>
          <button
            onClick={() => mintFaucet(1000)}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition"
          >
            + Mint 1,000 Testnet USDC
          </button>
        </div>
      </div>

      {/* Active Loan + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Active Loan Status</h2>
            <StatusBadge status={loan ? loan.status : "NONE"} />
          </div>

          {loading ? (
            <div className="space-y-3 py-4 animate-pulse">
              <div className="h-16 rounded-lg bg-slate-800/60" />
              <div className="h-4 w-1/2 rounded bg-slate-800/60" />
            </div>
          ) : loan ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-lg bg-slate-900/60 border border-slate-800/80 p-4">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">Loan ID</div>
                  <div className="font-mono text-sm font-semibold text-white mt-1 tabular-nums">
                    #{loan.loanId}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">
                    Principal
                  </div>
                  <div className="font-mono text-sm font-semibold text-white mt-1 tabular-nums">
                    {formatUsdc(loan.principal)} USDC
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">
                    Outstanding
                  </div>
                  <div className="font-mono text-sm font-semibold text-emerald-400 mt-1 tabular-nums">
                    {formatUsdc(loan.outstandingBalance)} USDC
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">Due Date</div>
                  <div className="text-sm font-medium text-slate-200 mt-1 tabular-nums">
                    {new Date(loan.dueDate).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                  <span>Repayment Progress</span>
                  <span>
                    {formatUsdc(loan.amountRepaid)} / {formatUsdc(loan.totalDue)} USDC (
                    {repaidPercent}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${repaidPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Link
                  href="/loan/repay"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Make Repayment
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center space-y-3">
              <p className="text-sm text-slate-400">You have no active loan right now.</p>
              <Link
                href="/loan/request"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                <HandCoins className="h-4 w-4" />
                Request Emergency Loan
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-3 shadow-sm">
          <h2 className="text-base font-semibold text-white">Quick Actions</h2>
          <div className="space-y-2.5 pt-1">
            <ActionLink
              href="/verify"
              icon={ShieldCheck}
              title="Student Verification"
              desc={student?.isVerified ? "Verified off-chain" : "Verify college email"}
            />
            <ActionLink
              href="/loan/request"
              icon={HandCoins}
              title="Request Loan"
              desc="Up to 500 MockUSDC"
            />
            <ActionLink
              href="/loan/repay"
              icon={CreditCard}
              title="Repay Loan"
              desc="Approve & repay MockUSDC"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionLink({
  href,
  icon: Icon,
  title,
  desc,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/50 p-3.5 hover:border-emerald-500/35 hover:bg-slate-800/60 transition"
    >
      <div className="flex items-center gap-3">
        <Icon className="h-4 w-4 text-emerald-400 shrink-0" />
        <div>
          <div className="text-sm font-medium text-white">{title}</div>
          <div className="text-xs text-slate-400">{desc}</div>
        </div>
      </div>
      <ArrowRight className="h-4 w-4 text-slate-500" />
    </Link>
  );
}
