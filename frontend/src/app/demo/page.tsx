"use client";

import { useState } from "react";
import { Activity, CheckCircle2, CircleAlert, Play, ShieldCheck } from "lucide-react";

type DemoResponse = {
  network: string;
  transactions: { label: string; hash: string; blockNumber: number | null }[];
  results: {
    sponsorDeposit: string; firstLoanId: string; firstLoanStatus: string; firstReputationScore: number;
    firstRepaymentCount: number; increasedBorrowingLimit: string; secondLoanId: string;
    secondLoanStatus: string; defaultedStudentRestricted: boolean; futureBorrowingBlocked: boolean; poolSupplied: string;
  };
};

const phases = [
  "Sponsor deposits 10,000 MockUSDC",
  "Student completes mock college verification",
  "Student requests a 500 MockUSDC loan",
  "Approver disburses the loan",
  "Student repays principal, interest, and fee",
  "Reputation increases after repayment",
  "Borrowing limit increases on-chain",
  "Second student receives a loan and misses repayment",
  "Loan moves through overdue to default",
  "Contract blocks the defaulted student from borrowing again",
];

export default function DemoPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState<DemoResponse | null>(null);
  async function runDemo() {
    setBusy(true); setError(""); setDemo(null);
    try {
      const response = await fetch("/api/demo", { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || `Demo failed (${response.status}).`);
      setDemo(body as DemoResponse);
    } catch (e) { setError(e instanceof Error ? e.message : "Local blockchain demo failed."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-5xl space-y-7 py-4">
    <header className="relative overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#0D1724] p-7 sm:p-9">
      <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full border border-cyan-300/10"/><div className="absolute -right-3 -top-7 h-44 w-44 rounded-full border border-emerald-300/10"/>
      <div className="relative max-w-2xl"><p className="flex items-center gap-2 text-sm text-cyan-200"><Activity className="h-4 w-4"/>Judge walkthrough · Local Hardhat</p><h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">CampusCred, from first deposit to earned trust.</h1><p className="mt-3 text-sm leading-6 text-slate-300">Run the complete student and sponsor story on a local EVM chain. Every entry below comes from a confirmed transaction; the loan, reputation, and restriction results are read from deployed contracts.</p><button onClick={runDemo} disabled={busy} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-300 px-5 py-3 font-semibold text-slate-950 disabled:cursor-wait disabled:opacity-60"><Play className="h-4 w-4 fill-current"/>{busy?"Running real local transactions…":"Run the full on-chain demo"}</button><p className="mt-3 text-xs text-slate-500">Requires a fresh local Hardhat deployment, a running local node, and CAMPUSCRED_LOCAL_DEMO=true. No external network or real funds.</p></div>
    </header>
    {busy&&<div role="status" className="flex items-center gap-3 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-sm text-cyan-100"><span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300"/>Waiting for local chain confirmations. Keep this page open.</div>}
    {error&&<div role="alert" className="flex gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100"><CircleAlert className="h-5 w-5 shrink-0 text-rose-300"/>{error}</div>}
    <section className="grid gap-5 lg:grid-cols-[.82fr_1.18fr]">
      <div className="rounded-xl border border-slate-800 bg-[#0D1320] p-5"><h2 className="font-semibold text-white">The demo sequence</h2><ol className="mt-5 space-y-4">{phases.map((phase,i)=><li key={phase} className="flex gap-3 text-sm"><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${demo?"bg-emerald-400/15 text-emerald-200":"bg-slate-800 text-slate-400"}`}>{demo?<CheckCircle2 className="h-4 w-4"/>:String(i+1).padStart(2,"0")}</span><span className={demo?"text-slate-200":"text-slate-400"}>{phase}</span></li>)}</ol></div>
      <div className="space-y-5">
        {demo&&<><div className="grid gap-3 sm:grid-cols-2"><Metric label="Sponsor deposit" value={`${demo.results.sponsorDeposit} mUSDC`}/><Metric label="First loan" value={`#${demo.results.firstLoanId} · ${demo.results.firstLoanStatus}`}/><Metric label="Reputation after repayment" value={`${demo.results.firstReputationScore} / 1000`}/><Metric label="New borrowing limit" value={`${demo.results.increasedBorrowingLimit} mUSDC`}/><Metric label="Second loan" value={`#${demo.results.secondLoanId} · ${demo.results.secondLoanStatus}`}/><Metric label="Future borrowing" value={demo.results.futureBorrowingBlocked?"Blocked on-chain":"Not blocked"}/></div><div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4"><p className="flex items-center gap-2 text-sm font-medium text-emerald-200"><ShieldCheck className="h-4 w-4"/>Verified contract outcomes</p><p className="mt-2 text-xs leading-5 text-slate-300">First student completed {demo.results.firstRepaymentCount} repayment and their limit moved to {demo.results.increasedBorrowingLimit} MockUSDC. The second student is restricted after default. Pool supplied balance: {demo.results.poolSupplied} MockUSDC.</p></div></>}
        <div className="rounded-xl border border-slate-800 bg-[#0D1320] p-5"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-white">Confirmed transaction receipts</h2>{demo&&<span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-200">{demo.transactions.length} mined</span>}</div>{!demo?<p className="mt-3 text-sm text-slate-500">Transaction hashes and block numbers appear here after the local chain confirms each action.</p>:<div className="mt-4 max-h-[560px] space-y-2 overflow-auto">{demo.transactions.map((tx,i)=><div key={`${tx.hash}-${i}`} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3"><div className="flex items-start justify-between gap-3"><p className="text-sm text-slate-200">{tx.label}</p><span className="shrink-0 text-[11px] text-emerald-300">Block {tx.blockNumber}</span></div><p className="mt-1 break-all font-mono text-[11px] text-slate-500">{tx.hash}</p></div>)}</div>}</div>
      </div>
    </section>
    <p className="text-xs text-slate-500">The defaulted borrower’s blocked follow-up request is validated with a contract call and is not shown as a transaction because the contract correctly rejects it.</p>
  </div>;
}

function Metric({label,value}:{label:string;value:string}){return <div className="rounded-xl border border-slate-800 bg-[#0D1320] p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 font-semibold tabular-nums text-white">{value}</p></div>}
