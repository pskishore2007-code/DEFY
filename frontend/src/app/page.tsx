"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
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
    <div className="space-y-10 pb-12 sm:space-y-14">
      <section className="relative isolate overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#101c20] shadow-[0_32px_90px_-50px_rgba(110,231,183,0.25)]">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-24 -top-36 h-[34rem] w-[34rem] rounded-full bg-emerald-300/[0.11] blur-[95px]" />
          <div className="absolute -bottom-56 left-[34%] h-[28rem] w-[28rem] rounded-full bg-cyan-400/[0.07] blur-[110px]" />
          <div className="absolute inset-0 opacity-[0.075] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:linear-gradient(to_right,black,transparent_75%)]" />
        </div>
        <div className="grid min-h-[470px] items-center gap-10 p-7 sm:p-10 lg:grid-cols-[1.15fr_.85fr] lg:p-14">
          <div className="relative z-10 max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-emerald-200/[0.08] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Student credit, made legible
            </div>
            <div className="space-y-4">
              <h1 className="max-w-[14ch] text-[2.55rem] font-semibold leading-[1.04] tracking-[-0.055em] text-white sm:text-6xl">
                A little room to keep moving.
              </h1>
              <p className="max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
                Campus costs rarely wait. CampusCred gives verified students a clear path to small,
                fixed-term testnet loans—and a repayment record they can build on.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/connect" className="group inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#b8f47b] px-5 text-sm font-bold text-[#142016] shadow-[0_8px_30px_-12px_rgba(184,244,123,.65)] transition hover:-translate-y-0.5 hover:bg-[#c9ff91]">
                Explore student flow <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link href="/lender" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.045] px-4 text-sm font-semibold text-slate-100 transition hover:border-white/25 hover:bg-white/[0.08]">
                <Landmark className="h-4 w-4 text-emerald-200" /> Sponsor the pool
              </Link>
              {!isConnected && <button onClick={connectDemo} className="px-2 py-2 text-xs font-medium text-slate-400 underline decoration-slate-600 underline-offset-4 transition hover:text-white">Preview with demo wallet</button>}
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5"><LockKeyhole className="h-3.5 w-3.5 text-emerald-300" /> Consent-first mock verification</span>
              <span className="inline-flex items-center gap-1.5"><BadgeCheck className="h-3.5 w-3.5 text-emerald-300" /> On-chain loan terms</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[390px] lg:mr-0">
            <div className="absolute -right-3 -top-4 z-10 flex items-center gap-2 rounded-xl border border-emerald-200/20 bg-[#182820] px-3 py-2 shadow-xl sm:-right-7">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-300/15 text-emerald-200"><CheckCircle2 className="h-4 w-4" /></span>
              <span><span className="block text-[10px] font-medium text-slate-400">Credit record</span><span className="block text-xs font-semibold text-emerald-100">Builds with repayment</span></span>
            </div>
            <div className="rounded-[24px] border border-white/10 bg-[#0a1316]/90 p-5 shadow-2xl backdrop-blur-xl sm:p-6">
              <div className="flex items-start justify-between">
                <div><div className="text-xs font-medium text-slate-400">Your first step</div><div className="mt-1 text-lg font-semibold tracking-tight text-white">Student credit line</div></div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200/15 bg-emerald-200/[0.08] text-emerald-200"><GraduationCap className="h-5 w-5" /></div>
              </div>
              <div className="mt-6 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
                <div className="flex items-center justify-between text-xs text-slate-400"><span>Initial borrowing cap</span><span className="rounded-full bg-emerald-300/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">Testnet</span></div>
                <div className="mt-2 flex items-end justify-between"><span className="font-mono text-3xl font-semibold tracking-tight text-white">500</span><span className="pb-1 text-sm font-medium text-slate-400">MockUSDC</span></div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full w-[42%] rounded-full bg-gradient-to-r from-emerald-300 to-lime-200" /></div>
                <div className="mt-2 flex justify-between text-[10px] text-slate-500"><span>Small, fixed amount</span><span>30 day term</span></div>
              </div>
              <div className="mt-4 space-y-3">
                <MiniStep number="01" title="Verify your student status" status="Mock verification" />
                <MiniStep number="02" title="Review terms and request" status="Wallet confirmed" />
                <MiniStep number="03" title="Repay and grow reputation" status="On-chain record" />
              </div>
              <Link href="/verify" className="mt-5 flex min-h-11 items-center justify-between rounded-xl bg-[#b8f47b] px-4 text-sm font-bold text-[#142016] transition hover:bg-[#c9ff91]">See how it works <ChevronRight className="h-4 w-4" /></Link>
            </div>
            <div className="absolute -bottom-5 -left-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#142125] px-3 py-2 shadow-xl sm:-left-8"><ArrowDownRight className="h-4 w-4 text-cyan-200" /><span className="text-[11px] font-medium text-slate-200">Transparent terms, every step</span></div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={CircleDollarSign} label="Pool liquidity" value={pool ? `${formatUsdc(pool.totalSupplied)}` : "—"} unit="MockUSDC" note="Testnet assets supplied" />
        <Metric icon={ArrowRight} label="Available to borrow" value={pool ? `${formatUsdc(pool.availableLiquidity)}` : "—"} unit="MockUSDC" note="Uncommitted pool balance" />
        <Metric icon={GraduationCap} label="Active student loans" value={pool ? String(pool.activeLoansCount) : "—"} unit="loans" note="One active loan per student" />
        <Metric icon={FileCheck2} label="First loan ceiling" value="500" unit="MockUSDC" note="30 day term · 7 day grace" />
      </section>

      <section className="grid gap-8 lg:grid-cols-[.7fr_1.3fr] lg:items-end">
        <div className="max-w-md space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-[.18em] text-emerald-300">A clear path forward</div>
          <h2 className="text-2xl font-semibold tracking-[-.035em] text-white sm:text-3xl">Built around the student journey.</h2>
          <p className="text-sm leading-6 text-slate-400">Simple steps and visible terms, with the important actions recorded on the EVM testnet.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <JourneyCard number="01" icon={ShieldCheck} title="Verify with consent" body="Complete a mock college check. The MVP stores only basic status and application metadata." />
          <JourneyCard number="02" icon={CircleDollarSign} title="Request a small loan" body="Review the borrowing limit, fixed demo interest and repayment window before submitting." />
          <JourneyCard number="03" icon={CheckCircle2} title="Repay and build" body="Repayment updates the on-chain record and can increase the next borrowing limit." />
        </div>
      </section>

      <section className="grid gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div className="flex gap-3"><div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-300/10 text-emerald-200"><LockKeyhole className="h-4 w-4" /></div><div><h3 className="text-sm font-semibold text-white">Designed for a testnet demo</h3><p className="mt-1 max-w-3xl text-xs leading-5 text-slate-400">CampusCred uses mock verification and MockUSDC. Wallet addresses and contract activity are public on-chain; sensitive identity documents are not collected by this MVP.</p></div></div>
        <Link href="/transactions" className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-emerald-200 transition hover:text-white">Explore transaction ledger <ArrowRight className="h-3.5 w-3.5" /></Link>
      </section>
    </div>
  );
}

function MiniStep({ number, title, status }: { number: string; title: string; status: string }) {
  return <div className="flex items-center gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.035] font-mono text-[10px] font-semibold text-emerald-200">{number}</span><span className="min-w-0 flex-1 text-xs font-medium text-slate-200">{title}</span><span className="hidden text-[10px] text-slate-500 sm:inline">{status}</span></div>;
}

function Metric({ icon: Icon, label, value, unit, note }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; unit: string; note: string }) {
  return <div className="group rounded-2xl border border-white/[0.075] bg-[#0c1417] p-4 transition hover:border-emerald-200/20 hover:bg-[#0f191b] sm:p-5"><div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-400">{label}</span><Icon className="h-4 w-4 text-emerald-200/70" /></div><div className="mt-4 flex items-baseline gap-2"><span className="font-mono text-2xl font-semibold tracking-tight text-white tabular-nums">{value}</span><span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{unit}</span></div><div className="mt-2 text-[11px] text-slate-500">{note}</div></div>;
}

function JourneyCard({ number, icon: Icon, title, body }: { number: string; icon: React.ComponentType<{ className?: string }>; title: string; body: string }) {
  return <div className="rounded-2xl border border-white/[0.075] bg-[#0c1417] p-4 sm:p-5"><div className="flex items-center justify-between"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-200/[0.08] text-emerald-200"><Icon className="h-4 w-4" /></div><span className="font-mono text-[10px] tracking-widest text-slate-600">{number}</span></div><h3 className="mt-5 text-sm font-semibold text-white">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-400">{body}</p></div>;
}
