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

function formatDueDate(value: string | number | Date): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatUpdatedTime(date: Date | null): string {
  if (!date) return "Just now";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function StudentDashboardPage() {
  const {
    address,
    chainId,
    expectedChainId,
    expectedNetworkName,
    hasMetaMask,
    isWrongNetwork,
    isConnected,
    isConnecting,
    error,
    connect,
    connectDemo,
    switchToTestnet,
    mintFaucet,
    usdcBalance,
  } = useWallet();
  const [data, setData] = useState<StudentLoanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    if (!address) {
      setData(null);
      setLastUpdated(null);
      return;
    }
    setLoading(true);
    getStudentLoan(address)
      .then((res) => {
        setData(res);
        setLastUpdated(new Date());
      })
      .finally(() => setLoading(false));
  }, [address]);

  if (!isConnected) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center max-w-xl mx-auto mt-4 space-y-4 shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200">
          <Wallet className="h-6 w-6 text-emerald-700" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Dashboard</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Connect your MetaMask wallet (or use the Demo Wallet) to view your verification status,
          borrowing limit, on-chain reputation score, and active loan.
        </p>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 space-y-1">
          <div>
            MetaMask status:{" "}
            <strong className={hasMetaMask ? "text-emerald-700" : "text-amber-700"}>
              {hasMetaMask ? "Detected" : "Not detected in browser"}
            </strong>
          </div>
          <div>
            Expected network:{" "}
            <strong className="text-slate-900">
              {expectedNetworkName} (Chain ID {expectedChainId})
            </strong>
          </div>
        </div>
        {error && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 text-left">
            {error}
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            onClick={connect}
            disabled={isConnecting}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition shadow-sm"
          >
            {isConnecting ? "Connecting..." : "Connect MetaMask"}
          </button>
          <button
            onClick={connectDemo}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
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
    <div className="space-y-5">
      {/* Single Clear Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Dashboard</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage your off-chain verification, borrowing limit, and active testnet loan.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500 shadow-sm">
          Source:
          <strong className="text-emerald-700 uppercase font-mono">
            {data?.source || "demo"}
          </strong>
        </span>
      </div>

      {/* Wrong Network Banner */}
      {isWrongNetwork && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-rose-900">
            <strong className="font-semibold">Wrong Network:</strong> Connected to Chain ID{" "}
            <span className="font-mono font-semibold">{chainId}</span>. Switch to{" "}
            <span className="font-semibold">
              {expectedNetworkName} (Chain ID {expectedChainId})
            </span>
            .
          </div>
          <button
            onClick={() => switchToTestnet(expectedChainId)}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition shrink-0"
          >
            Switch Network
          </button>
        </div>
      )}

      {/* Compact Verification Banner */}
      {!loading && student && !student.isVerified && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs sm:text-sm">
              <span className="font-semibold text-amber-950">Student Verification Required:</span>
              <span className="text-amber-800">
                Complete consent-based college email verification to unlock your 500 USDC limit.
              </span>
            </div>
          </div>
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600 transition shadow-sm shrink-0"
          >
            Verify Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Top Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Borrowing Limit
            </span>
            <ShieldCheck
              className={`h-4 w-4 ${student?.isVerified ? "text-emerald-600" : "text-slate-400"}`}
            />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
              {formatUsdc(student?.borrowingLimit ?? 500)}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              USDC
            </span>
          </div>
          <div className="text-xs text-slate-500">
            {student?.isVerified ? "Verified student tier" : "Pending college verification"}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              On-Chain Reputation
            </span>
            <Award className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {repScore}
              </span>
              <span className="text-xs font-mono text-slate-500">/ 850</span>
            </div>
            <span className="text-xs font-semibold text-emerald-700">{repTier}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${repPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Wallet Balance
            </span>
            <Droplets className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
              {formatUsdc(usdcBalance)}
            </span>
            <span className="text-xs font-medium text-slate-500">MockUSDC</span>
          </div>
          <div>
            <button
              onClick={() => mintFaucet(1000)}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition"
            >
              + Mint 1,000 Testnet USDC
            </button>
          </div>
        </div>
      </div>

      {/* Active Loan + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Active Loan Status</h2>
              <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                Last updated: {formatUpdatedTime(lastUpdated)}
              </p>
            </div>
            <StatusBadge status={loan ? loan.status : "NONE"} />
          </div>

          {loading ? (
            <div className="space-y-3 py-4 animate-pulse">
              <div className="h-20 rounded-xl bg-slate-100" />
              <div className="h-4 w-1/2 rounded bg-slate-100" />
            </div>
          ) : loan ? (
            <div className="space-y-4">
              {/* Highlighted Outstanding + Supporting Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4 items-center">
                <div className="sm:col-span-5 sm:border-r sm:border-slate-200 sm:pr-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Outstanding
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-mono text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums">
                      {formatUsdc(loan.outstandingBalance)}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">USDC</span>
                  </div>
                </div>

                <div className="sm:col-span-7 grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-xs font-medium text-slate-500">Loan ID</div>
                    <div className="font-mono text-sm font-semibold text-slate-900 mt-1 tabular-nums">
                      #{loan.loanId}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500">Principal</div>
                    <div className="font-mono text-sm font-semibold text-slate-900 mt-1 tabular-nums">
                      {formatUsdc(loan.principal)} USDC
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500">Due Date</div>
                    <div className="text-sm font-semibold text-slate-900 mt-1 tabular-nums">
                      {formatDueDate(loan.dueDate)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span className="font-medium">Repayment Progress</span>
                  <span className="font-mono font-medium text-slate-700">
                    {formatUsdc(loan.amountRepaid)} / {formatUsdc(loan.totalDue)} USDC (
                    {repaidPercent}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${repaidPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Link
                  href="/loan/repay"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition shadow-sm"
                >
                  <CreditCard className="h-4 w-4" />
                  Make Repayment
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-8 text-center space-y-3">
              <p className="text-sm text-slate-600">You have no active loan right now.</p>
              <Link
                href="/loan/request"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition shadow-sm"
              >
                <HandCoins className="h-4 w-4" />
                Request Emergency Loan
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Quick Actions</h2>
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
      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 hover:border-emerald-300 hover:bg-emerald-50/40 transition"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 text-emerald-700">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 truncate">{title}</div>
          <div className="text-xs text-slate-500 truncate">{desc}</div>
        </div>
      </div>
      <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
    </Link>
  );
}
