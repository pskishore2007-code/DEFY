"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ArrowRight,
  Lock,
  Landmark,
  GraduationCap,
  CheckCircle2,
  Coins,
  FileCheck2,
  Database,
} from "lucide-react";
import { getPoolSummary } from "@/lib/api";
import { formatUsdc } from "@/lib/contracts";
import { PoolSummary } from "@/types";
import { useWallet } from "@/context/WalletContext";

export default function LandingPage() {
  const [pool, setPool] = useState<PoolSummary | null>(null);
  const { isConnected, connect, connectDemo } = useWallet();

  useEffect(() => {
    getPoolSummary().then(setPool);
  }, []);

  return (
    <div className="space-y-10 pb-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0E1525] via-[#0B101D] to-[#08131A] p-8 sm:p-12 shadow-sm">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Privacy-Preserving EVM Testnet Protocol
          </div>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.15]">
            When campus costs can’t wait, credit should be clear.
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            Students often face urgent costs before traditional support arrives. CampusCred offers
            verified students a transparent path to small testnet loans, with clear terms and a
            repayment record that can build reputation.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/connect"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition shadow-sm"
            >
              Start as a student
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/lender"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-800/60 px-5 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-800 transition"
            >
              <Landmark className="h-4 w-4 text-cyan-400" />
              Lender / Sponsor Pool
            </Link>
            {!isConnected && (
              <>
                <button
                  onClick={connect}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300 hover:bg-emerald-500/20 transition"
                >
                  Connect MetaMask
                </button>
                <button
                  onClick={connectDemo}
                  className="text-xs font-medium text-slate-400 hover:text-slate-200 underline underline-offset-4 px-2 py-2"
                >
                  Try Demo Wallet
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Protocol Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Pool Total Value Locked"
          value={pool ? `${formatUsdc(pool.totalSupplied)} USDC` : "25,000.00 USDC"}
          sub="Testnet MockUSDC supplied"
        />
        <StatCard
          label="Available Liquidity"
          value={pool ? `${formatUsdc(pool.availableLiquidity)} USDC` : "18,450.00 USDC"}
          sub="Unlocked & ready to disburse"
        />
        <StatCard
          label="Active Student Loans"
          value={pool ? String(pool.activeLoansCount) : "16"}
          sub="Enforced max 1 per student"
        />
        <StatCard
          label="Initial Borrowing Cap"
          value="500.00 USDC"
          sub="30-day term · 7-day grace"
        />
      </section>

      {/* How It Works */}
      <section className="space-y-5">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">Protocol Architecture</h2>
          <p className="text-sm text-slate-400 mt-1">
            Three-layer separation between student/lender UI, off-chain consent engine, and
            Solidity escrow contracts.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <StepCard
            step="01"
            icon={GraduationCap}
            title="Consent-Based Verification"
            desc="Students verify their college email off-chain with explicit consent. Only a cryptographic verificationHash is committed on-chain."
          />
          <StepCard
            step="02"
            icon={Coins}
            title="Instant Pool Disbursement"
            desc="Eligible requests up to 500 MockUSDC are disbursed from CampusCredPool directly to the student wallet via CampusCredLoan."
          />
          <StepCard
            step="03"
            icon={FileCheck2}
            title="Repay & Build Reputation"
            desc="On-time MockUSDC repayments unlock pool liquidity, route protocol fees to CampusCredTreasury, and raise credit limits."
          />
        </div>
      </section>

      {/* Data Boundary & Safety */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-emerald-400" />
            <h3 className="text-base font-semibold text-white">Off-Chain vs On-Chain Boundary</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3.5 space-y-2">
              <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-cyan-400" />
                Off-Chain Only (Private)
              </div>
              <ul className="space-y-1 text-slate-400">
                <li>• College email &amp; student name</li>
                <li>• Consent timestamps &amp; risk inputs</li>
                <li>• Verification tokens &amp; metadata</li>
              </ul>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3.5 space-y-2">
              <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                On-Chain Ledger (Public)
              </div>
              <ul className="space-y-1 text-slate-400">
                <li>• Wallet &amp; bytes32 verificationHash</li>
                <li>• Loan principal, terms &amp; status</li>
                <li>• Repayments &amp; reputation score</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-cyan-400" />
              <h3 className="text-base font-semibold text-white">Security &amp; Prototype Scope</h3>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Smart contracts enforce OpenZeppelin <code className="text-slate-200">AccessControl</code>,{" "}
              <code className="text-slate-200">ReentrancyGuard</code>,{" "}
              <code className="text-slate-200">SafeERC20</code>, and{" "}
              <code className="text-slate-200">Pausable</code>. This educational hackathon prototype
              runs exclusively on EVM testnets using MockUSDC.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800/80">
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Start Verification →
            </Link>
            <Link
              href="/transactions"
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              Inspect Transaction Ledger →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-5 shadow-sm">
      <div className="text-xs font-medium text-slate-400">{label}</div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-white font-mono tabular-nums">
        {value}
      </div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
    </div>
  );
}

function StepCard({
  step,
  icon: Icon,
  title,
  desc,
}: {
  step: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 space-y-3 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
          <Icon className="h-5 w-5" />
        </div>
        <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-500">
          STEP {step}
        </span>
      </div>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
}
