"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  FileCheck2,
  GraduationCap,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getPoolSummary } from "@/lib/api";
import { formatUsdc } from "@/lib/contracts";
import { PoolSummary } from "@/types";
import { useWallet } from "@/context/WalletContext";

export default function LandingPage() {
  const [pool, setPool] = useState<PoolSummary | null>(null);
  const { isConnected, connectDemo } = useWallet();

  useEffect(() => {
    getPoolSummary().then(setPool).catch(() => setPool(null));
  }, []);

  return (
    <div className="space-y-10 pb-12 sm:space-y-12">
      {/* Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-emerald-100/70 blur-3xl" />
          <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-teal-50/80 blur-3xl" />
        </div>

        <div className="relative grid items-center gap-10 p-7 sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:p-12">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Verified Student Micro-Credit
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl font-bold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
                Responsible credit for verified students.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                CampusCred pairs consent-based off-chain student verification with transparent,
                fixed-term testnet USDC loans—helping students cover urgent academic expenses while
                building an on-chain repayment record.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/student"
                className="group inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Start Student Flow
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/lender"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                <Landmark className="h-4 w-4 text-emerald-600" />
                Sponsor the Pool
              </Link>
              {!isConnected && (
                <button
                  onClick={connectDemo}
                  className="px-2 py-2 text-sm font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition hover:text-slate-900"
                >
                  Preview with Demo Wallet
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <LockKeyhole className="h-4 w-4 text-emerald-600" />
                Consent-first off-chain verification
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-emerald-600" />
                On-chain loan terms &amp; reputation
              </span>
            </div>
          </div>

          {/* Right Preview Card (clean, zero overlapping badges) */}
          <div className="mx-auto w-full max-w-[400px] lg:mr-0">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6 shadow-md">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Starter Credit Line
                  </div>
                  <div className="mt-1 text-lg font-semibold tracking-tight text-slate-900">
                    Student Credit Line
                  </div>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <GraduationCap className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium">Initial borrowing limit</span>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Testnet
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                    500
                  </span>
                  <span className="text-sm font-medium text-slate-500">MockUSDC</span>
                </div>
                <div className="mt-3.5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-[42%] rounded-full bg-emerald-500" />
                </div>
                <div className="mt-2 flex justify-between text-xs text-slate-500">
                  <span>Fixed cap · 1 active loan</span>
                  <span>30-day term</span>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <MiniStep number="01" title="Verify student status" status="Off-chain" />
                <MiniStep number="02" title="Review terms & request" status="MetaMask" />
                <MiniStep number="03" title="Repay & build reputation" status="On-chain" />
              </div>

              <Link
                href="/verify"
                className="mt-5 flex min-h-11 items-center justify-between rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                Start Verification
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Pool Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={CircleDollarSign}
          label="Pool Liquidity"
          value={pool ? `${formatUsdc(pool.totalSupplied)}` : "—"}
          unit="MockUSDC"
          note="Testnet assets supplied"
        />
        <Metric
          icon={ArrowRight}
          label="Available to Borrow"
          value={pool ? `${formatUsdc(pool.availableLiquidity)}` : "—"}
          unit="MockUSDC"
          note="Uncommitted pool balance"
        />
        <Metric
          icon={GraduationCap}
          label="Active Student Loans"
          value={pool ? String(pool.activeLoansCount) : "—"}
          unit="loans"
          note="One active loan per student"
        />
        <Metric
          icon={FileCheck2}
          label="Initial Borrowing Limit"
          value="500"
          unit="MockUSDC"
          note="30-day term · 7-day grace"
        />
      </section>

      {/* How It Works */}
      <section className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-end">
        <div className="max-w-md space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Transparent Student Lending
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How CampusCred works.
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Three verifiable steps from off-chain consent to on-chain repayment on the EVM testnet.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <JourneyCard
            number="01"
            icon={ShieldCheck}
            title="Verify with Consent"
            body="Complete a mock college check. Sensitive identity details stay off-chain; only verification status is recorded."
          />
          <JourneyCard
            number="02"
            icon={CircleDollarSign}
            title="Request a Fixed Loan"
            body="Review your borrowing limit, fixed demo interest, and repayment window before signing with your wallet."
          />
          <JourneyCard
            number="03"
            icon={CheckCircle2}
            title="Repay & Build Credit"
            body="Timely repayment updates your on-chain reputation score and unlocks higher future borrowing limits."
          />
        </div>
      </section>

      {/* Transparency Footer Callout */}
      <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6 shadow-sm">
        <div className="flex gap-3.5">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
            <LockKeyhole className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Built for Testnet Transparency
            </h3>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
              CampusCred uses mock verification and MockUSDC. Wallet addresses and contract events
              are public on-chain; sensitive personal documents are never stored on-chain.
            </p>
          </div>
        </div>
        <Link
          href="/transactions"
          className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-emerald-700 transition hover:text-emerald-800"
        >
          Explore Transaction Ledger
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}

function MiniStep({ number, title, status }: { number: string; title: string; status: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 border border-slate-200/70">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-50 border border-emerald-200 font-mono text-xs font-semibold text-emerald-700">
        {number}
      </span>
      <span className="min-w-0 flex-1 text-sm font-medium text-slate-800">{title}</span>
      <span className="hidden text-xs font-medium text-slate-500 sm:inline">{status}</span>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  unit,
  note,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  unit: string;
  note: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600">{label}</span>
        <Icon className="h-4 w-4 text-emerald-600" />
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
          {value}
        </span>
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {unit}
        </span>
      </div>
      <div className="mt-2 text-xs text-slate-500">{note}</div>
    </div>
  );
}

function JourneyCard({
  number,
  icon: Icon,
  title,
  body,
}: {
  number: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
          <Icon className="h-5 w-5" />
        </div>
        <span className="font-mono text-xs font-semibold tracking-widest text-slate-400">
          {number}
        </span>
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
    </div>
  );
}
