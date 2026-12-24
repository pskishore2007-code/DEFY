"use client";

import { useState, type ComponentType } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  CircleCheck,
  Clock3,
  ExternalLink,
  FlaskConical,
  Landmark,
  LockKeyhole,
  Play,
  ShieldAlert,
  Sparkles,
  WalletCards,
} from "lucide-react";

type DemoResponse = {
  network: string;
  transactions: { label: string; hash: string; blockNumber: number | null }[];
  results: {
    sponsorDeposit: string;
    firstLoanId: string;
    firstLoanStatus: string;
    firstReputationScore: number;
    firstRepaymentCount: number;
    increasedBorrowingLimit: string;
    secondLoanId: string;
    secondLoanStatus: string;
    defaultedStudentRestricted: boolean;
    futureBorrowingBlocked: boolean;
    poolSupplied: string;
  };
};

const phases = [
  { title: "Sponsor funds the pool", detail: "10,000 MockUSDC deposit", icon: Landmark },
  { title: "Student verifies", detail: "Mock college verification", icon: BadgeCheck },
  { title: "Loan is requested", detail: "500 MockUSDC principal", icon: WalletCards },
  { title: "Loan is disbursed", detail: "Confirmed by the approver", icon: ArrowDownToLine },
  { title: "Student repays", detail: "Principal, demo interest & fee", icon: CircleCheck },
  { title: "Reputation grows", detail: "Borrowing limit increases", icon: Sparkles },
  { title: "Second student borrows", detail: "A separate 500 MockUSDC loan", icon: WalletCards },
  { title: "Repayment is missed", detail: "Loan moves past its grace period", icon: Clock3 },
  { title: "Default is recorded", detail: "Further borrowing is blocked", icon: ShieldAlert },
];

export default function DemoPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState<DemoResponse | null>(null);

  async function runDemo() {
    setBusy(true);
    setError("");
    setDemo(null);
    try {
      const response = await fetch("/api/demo", { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || `Demo failed (${response.status}).`);
      setDemo(body as DemoResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Local blockchain demo failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-12 sm:space-y-9">
      <section className="relative isolate overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#101b1d] p-6 shadow-[0_28px_80px_-48px_rgba(97,215,161,.24)] sm:p-9 lg:p-11">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-28 -top-40 h-[30rem] w-[30rem] rounded-full bg-emerald-300/[0.09] blur-[90px]" />
          <div className="absolute -right-10 top-8 h-64 w-64 rounded-full border border-emerald-100/[0.07]" />
          <div className="absolute right-8 top-20 h-44 w-44 rounded-full border border-cyan-100/[0.06]" />
        </div>
        <div className="relative grid gap-8 lg:grid-cols-[1fr_290px] lg:items-end">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/15 bg-emerald-200/[0.07] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.17em] text-emerald-100"><FlaskConical className="h-3.5 w-3.5" /> Judge walkthrough <span className="text-emerald-100/40">/</span> Local chain</div>
            <h1 className="mt-5 max-w-[17ch] text-3xl font-semibold leading-[1.08] tracking-[-.045em] text-white sm:text-5xl">From first deposit to earned trust.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base sm:leading-7">Watch the complete CampusCred story on a local EVM chain: pool funding, student repayment, a reputation increase, and a default that blocks future borrowing.</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button onClick={runDemo} disabled={busy} className="group inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-[#b8f47b] px-5 text-sm font-bold text-[#142016] shadow-[0_8px_28px_-12px_rgba(184,244,123,.65)] transition hover:-translate-y-0.5 hover:bg-[#c9ff91] disabled:cursor-wait disabled:opacity-60 disabled:hover:translate-y-0"><Play className="h-4 w-4 fill-current" />{busy ? "Running local transactions…" : "Run the full on-chain demo"}<ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" /></button>
              {demo && <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-200"><CircleCheck className="h-4 w-4" /> Demo completed · {demo.transactions.length} confirmed transactions</span>}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.09] bg-[#081112]/65 p-4 backdrop-blur-sm sm:p-5">
            <div className="flex items-center justify-between"><div className="text-[10px] font-bold uppercase tracking-[.16em] text-slate-500">Execution environment</div><span className="flex items-center gap-1.5 rounded-full bg-emerald-300/[0.09] px-2.5 py-1 text-[10px] font-semibold text-emerald-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />LOCAL ONLY</span></div>
            <div className="mt-4 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-emerald-200"><Activity className="h-5 w-5" /></span><div><div className="text-sm font-semibold text-white">Hardhat network</div><div className="mt-0.5 text-xs text-slate-500">MockUSDC · no external funds</div></div></div>
            <div className="mt-4 border-t border-white/[0.07] pt-3 text-[11px] leading-5 text-slate-400"><LockKeyhole className="mr-1.5 inline h-3.5 w-3.5 text-emerald-200" />Requires a running local node, fresh deployment, and <code className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-slate-300">CAMPUSCRED_LOCAL_DEMO=true</code>.</div>
          </div>
        </div>
      </section>

      {busy && <div role="status" className="flex items-start gap-3 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.045] p-4 text-sm text-cyan-100"><span className="mt-1 h-2 w-2 animate-pulse rounded-full bg-cyan-200" /><div><div className="font-semibold">Waiting for local chain confirmations</div><div className="mt-1 text-xs text-cyan-100/65">The demo sends each transaction in sequence. Keep this page open.</div></div></div>}
      {error && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-300/20 bg-rose-300/[0.05] p-4 text-sm text-rose-100"><CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" /><div><div className="font-semibold">The demo could not finish</div><div className="mt-1 text-xs leading-5 text-rose-100/75">{error}</div></div></div>}

      {demo && <section aria-label="Demo results" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ResultCard label="Pool supplied" value={demo.results.poolSupplied} unit="MockUSDC" icon={Landmark} />
        <ResultCard label="First student limit" value={demo.results.increasedBorrowingLimit} unit="MockUSDC" icon={ArrowRight} />
        <ResultCard label="Reputation" value={String(demo.results.firstReputationScore)} unit="score" icon={Sparkles} />
        <ResultCard label="Defaulted borrower" value={demo.results.futureBorrowingBlocked ? "Blocked" : "Not blocked"} unit="on-chain" icon={ShieldAlert} alert={demo.results.futureBorrowingBlocked} />
      </section>}

      <section className="grid gap-4 lg:grid-cols-[.88fr_1.12fr] lg:items-start">
        <div className="overflow-hidden rounded-2xl border border-white/[0.075] bg-[#0c1417]">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4 sm:px-6"><div><div className="text-[10px] font-bold uppercase tracking-[.16em] text-emerald-200">Walkthrough</div><h2 className="mt-1 text-base font-semibold text-white">The demo sequence</h2></div><span className="rounded-full border border-white/[0.08] bg-white/[0.035] px-2.5 py-1 text-[10px] font-medium text-slate-400">{phases.length} steps</span></div>
          <ol className="p-3 sm:p-4">{phases.map((phase, i) => { const Icon = phase.icon; const complete = Boolean(demo); return <li key={phase.title} className="relative flex gap-3 rounded-xl px-2.5 py-3 transition hover:bg-white/[0.025] sm:gap-3.5">{i < phases.length - 1 && <span className="absolute bottom-[-10px] left-[23px] top-[42px] w-px bg-white/[0.07]" />}<span className={`relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${complete ? "border-emerald-200/15 bg-emerald-200/[0.09] text-emerald-200" : "border-white/[0.07] bg-white/[0.035] text-slate-500"}`}>{complete ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}</span><span className="min-w-0 flex-1 pt-0.5"><span className={`block text-xs font-semibold ${complete ? "text-slate-100" : "text-slate-300"}`}>{phase.title}</span><span className="mt-1 block text-[11px] leading-4 text-slate-500">{phase.detail}</span></span><span className="pt-1 font-mono text-[10px] text-slate-600">{String(i + 1).padStart(2, "0")}</span></li>; })}</ol>
          <div className="border-t border-white/[0.06] px-5 py-3 text-[10px] leading-5 text-slate-500 sm:px-6">The blocked follow-up request is checked against the contract and correctly reverts; it does not create a transaction receipt.</div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/[0.075] bg-[#0c1417]">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4 sm:px-6"><div><div className="text-[10px] font-bold uppercase tracking-[.16em] text-cyan-200">On-chain activity</div><h2 className="mt-1 text-base font-semibold text-white">Transaction receipts</h2></div>{demo ? <span className="flex items-center gap-1.5 rounded-full border border-emerald-200/10 bg-emerald-200/[0.07] px-2.5 py-1 text-[10px] font-semibold text-emerald-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />{demo.transactions.length} mined</span> : <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10px] text-slate-500">Awaiting demo</span>}</div>
          {!demo ? <div className="flex min-h-[280px] flex-col items-center justify-center px-6 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.025] text-slate-500"><Activity className="h-5 w-5" /></span><p className="mt-4 text-sm font-medium text-slate-300">Receipts will appear here</p><p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">Transaction hashes and block numbers are shown after each action is confirmed by the local chain.</p></div> : <div className="max-h-[660px] space-y-2 overflow-auto p-3 sm:p-4">{demo.transactions.map((tx, i) => <article key={`${tx.hash}-${i}`} className="rounded-xl border border-white/[0.06] bg-[#091113] p-3.5 transition hover:border-white/[0.12]"><div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-2.5"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-200/[0.08] font-mono text-[9px] font-semibold text-emerald-200">{String(i + 1).padStart(2, "0")}</span><p className="text-xs font-medium leading-5 text-slate-200">{tx.label}</p></div><span className="shrink-0 rounded-md bg-white/[0.045] px-2 py-1 font-mono text-[9px] text-slate-400">Block {tx.blockNumber ?? "—"}</span></div><div className="mt-2.5 flex items-center gap-1.5 border-t border-white/[0.05] pt-2.5"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" /><p className="min-w-0 flex-1 truncate font-mono text-[10px] text-slate-500" title={tx.hash}>{tx.hash}</p><ExternalLink className="h-3 w-3 shrink-0 text-slate-600" /></div></article>)}</div>}
          {demo && <div className="flex items-center gap-2 border-t border-white/[0.06] px-5 py-3 text-[10px] text-slate-500 sm:px-6"><CircleCheck className="h-3.5 w-3.5 text-emerald-300" />Every receipt shown here was mined on {demo.network || "the local Hardhat chain"}.</div>}
        </div>
      </section>
    </div>
  );
}

function ResultCard({ label, value, unit, icon: Icon, alert = false }: { label: string; value: string; unit: string; icon: ComponentType<{ className?: string }>; alert?: boolean }) {
  return <div className={`rounded-2xl border p-4 sm:p-5 ${alert ? "border-amber-200/15 bg-[#17170f]" : "border-white/[0.075] bg-[#0c1417]"}`}><div className="flex items-center justify-between"><span className="text-[11px] font-medium text-slate-400">{label}</span><Icon className={`h-4 w-4 ${alert ? "text-amber-200" : "text-emerald-200/70"}`} /></div><div className="mt-3 flex items-baseline gap-2"><span className={`font-mono text-xl font-semibold tracking-tight tabular-nums ${alert ? "text-amber-100" : "text-white"}`}>{value}</span><span className="text-[9px] font-semibold uppercase tracking-wide text-slate-600">{unit}</span></div></div>;
}
