"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import { ArrowDownToLine, ArrowUpFromLine, Landmark, RefreshCw, Wallet, ExternalLink } from "lucide-react";
import { useWallet } from "@/context/WalletContext";
import { CAMPUS_CRED_LOAN_READ_ABI, CAMPUS_CRED_POOL_ABI, CAMPUS_CRED_TREASURY_ABI, CONTRACT_ADDRESSES, MOCK_USDC_ABI, formatUsdc, isDeployedAddress, parseUsdc, SUPPORTED_TESTNETS } from "@/lib/contracts";

type EventRow = { kind: string; amount: bigint; loanId?: string; hash: string; blockNumber: number; account?: string };
type Metrics = { supplied: bigint; available: bigint; locked: bigint; lenderShare: bigint; repaid: bigint; active: bigint; completed: bigint; overdue: bigint; defaulted: bigint; expected: bigint; fees: bigint; events: EventRow[]; activeCount: number; completedCount: number; overdueCount: number; defaultedCount: number };
const zeroMetrics: Metrics = { supplied: BigInt(0), available: BigInt(0), locked: BigInt(0), lenderShare: BigInt(0), repaid: BigInt(0), active: BigInt(0), completed: BigInt(0), overdue: BigInt(0), defaulted: BigInt(0), expected: BigInt(0), fees: BigInt(0), events: [], activeCount: 0, completedCount: 0, overdueCount: 0, defaultedCount: 0 };

export default function LenderDashboardPage() {
  const { address, isConnected, isDemoMode, connect, connectDemo, getSigner, refreshBalances, usdcBalance } = useWallet();
  const [data, setData] = useState<Metrics>(zeroMetrics);
  const [amount, setAmount] = useState("250");
  const [mode, setMode] = useState<"deposit" | "withdraw">("deposit");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [txHash, setTxHash] = useState("");
  const canRead = isConnected && !isDemoMode && isDeployedAddress(CONTRACT_ADDRESSES.pool) && isDeployedAddress(CONTRACT_ADDRESSES.loan) && typeof window !== "undefined" && Boolean(window.ethereum);

  const refresh = useCallback(async () => {
    if (!address || isDemoMode || !isDeployedAddress(CONTRACT_ADDRESSES.pool) || !isDeployedAddress(CONTRACT_ADDRESSES.loan) || typeof window === "undefined" || !window.ethereum) { setData(zeroMetrics); return; }
    setLoading(true); setError("");
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      if (Number(network.chainId) !== Number(process.env.NEXT_PUBLIC_CHAIN_ID || 11155111)) throw new Error("Switch MetaMask to the configured CampusCred testnet.");
      const pool = new ethers.Contract(CONTRACT_ADDRESSES.pool, CAMPUS_CRED_POOL_ABI, provider);
      const loan = new ethers.Contract(CONTRACT_ADDRESSES.loan, CAMPUS_CRED_LOAN_READ_ABI, provider);
      const [supplied, available, locked, lenderShare] = await Promise.all([pool.totalSupplied(), pool.availableLiquidity(), pool.totalLocked(), pool.lenderBalances(address)]);
      const latest = await provider.getBlockNumber();
      const from = Math.max(0, latest - 250_000);
      const requested = await loan.queryFilter(loan.filters.LoanRequested(), from, latest);
      const disbursed = await loan.queryFilter(loan.filters.LoanDisbursed(), from, latest);
      const completedLogs = await loan.queryFilter(loan.filters.LoanCompleted(), from, latest);
      const overdueLogs = await loan.queryFilter(loan.filters.LoanOverdue(), from, latest);
      const defaultLogs = await loan.queryFilter(loan.filters.LoanDefaulted(), from, latest);
      const repaymentLogs = await loan.queryFilter(loan.filters.RepaymentMade(), from, latest);
      const ids = Array.from(new Set(disbursed.map((log: any) => String(log.args.loanId))));
      const loanRecords = await Promise.all(ids.map(async id => ({ id, data: await loan.getLoan(id) })));
      let active = BigInt(0), completed = BigInt(0), overdue = BigInt(0), defaulted = BigInt(0), expected = BigInt(0);
      let activeCount = 0, completedCount = 0, overdueCount = 0, defaultedCount = 0;
      for (const record of loanRecords) {
        const l = record.data; const principal = BigInt(l.principal); const total = principal + BigInt(l.interestAmount) + BigInt(l.feeAmount); const repaid = BigInt(l.totalRepaid); const remaining = total > repaid ? total - repaid : BigInt(0);
        if (Number(l.status) === 5) { active += principal; expected += remaining; activeCount++; }
        if (Number(l.status) === 6) { overdue += principal; expected += remaining; overdueCount++; }
        if (Number(l.status) === 7) { completed += principal; completedCount++; }
        if (Number(l.status) === 8) { defaulted += principal; defaultedCount++; }
      }
      const events: EventRow[] = [
        ...requested.map((l: any) => ({ kind: "Loan requested", amount: l.args.amount, loanId: String(l.args.loanId), hash: l.transactionHash, blockNumber: l.blockNumber, account: l.args.borrower })),
        ...disbursed.map((l: any) => ({ kind: "Loan disbursed", amount: l.args.amount, loanId: String(l.args.loanId), hash: l.transactionHash, blockNumber: l.blockNumber, account: l.args.borrower })),
        ...repaymentLogs.map((l: any) => ({ kind: "Repayment", amount: l.args.amount, loanId: String(l.args.loanId), hash: l.transactionHash, blockNumber: l.blockNumber, account: l.args.borrower })),
        ...completedLogs.map((l: any) => ({ kind: "Loan completed", amount: BigInt(0), loanId: String(l.args.loanId), hash: l.transactionHash, blockNumber: l.blockNumber, account: l.args.borrower })),
        ...overdueLogs.map((l: any) => ({ kind: "Loan overdue", amount: BigInt(0), loanId: String(l.args.loanId), hash: l.transactionHash, blockNumber: l.blockNumber, account: l.args.borrower })),
        ...defaultLogs.map((l: any) => ({ kind: "Loan defaulted", amount: BigInt(0), loanId: String(l.args.loanId), hash: l.transactionHash, blockNumber: l.blockNumber, account: l.args.borrower })),
      ].sort((a, b) => b.blockNumber - a.blockNumber).slice(0, 12);
      const repaymentSum = repaymentLogs.reduce((sum: bigint, log: any) => sum + log.args.amount, BigInt(0));
      let fees = BigInt(0);
      if (isDeployedAddress(CONTRACT_ADDRESSES.treasury)) fees = await new ethers.Contract(CONTRACT_ADDRESSES.treasury, CAMPUS_CRED_TREASURY_ABI, provider).totalFeesCollected();
      setData({ supplied, available, locked, lenderShare, repaid: repaymentSum, active, completed, overdue, defaulted, expected, fees, events, activeCount, completedCount, overdueCount, defaultedCount });
      if (from > 0 && requested.length === 0 && disbursed.length === 0) setNotice("Showing events from the most recent 250,000 blocks."); else setNotice("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not read contract state."); }
    finally { setLoading(false); }
  }, [address, isDemoMode]);

  useEffect(() => { void refresh(); }, [refresh]);
  const maxWithdraw = data.available < data.lenderShare ? data.available : data.lenderShare;
  const metrics = useMemo(() => [
    { name: "Total pool liquidity", value: data.supplied, color: "bg-cyan-400" },
    { name: "Active loan amount", value: data.active, color: "bg-emerald-400" },
    { name: "Repaid amount", value: data.repaid, color: "bg-sky-400" },
    { name: "Defaulted principal", value: data.defaulted, color: "bg-rose-400" },
    { name: "Available withdrawal", value: maxWithdraw, color: "bg-amber-300" },
  ], [data, maxWithdraw]);

  async function transact(e: React.FormEvent) {
    e.preventDefault(); setError(""); setNotice(""); setTxHash("");
    if (!canRead) { setError("Connect MetaMask to the configured testnet and set deployed contract addresses to transact."); return; }
    let parsed: bigint; try { parsed = parseUsdc(amount); } catch { setError("Enter a valid MockUSDC amount."); return; }
    if (parsed <= BigInt(0)) { setError("Amount must be greater than zero."); return; }
    if (mode === "withdraw" && parsed > maxWithdraw) { setError(`You can withdraw up to ${formatUsdc(maxWithdraw)} MockUSDC right now.`); return; }
    setBusy(true);
    try {
      const signer = await getSigner(); if (!signer) throw new Error("Wallet signer is unavailable.");
      const pool = new ethers.Contract(CONTRACT_ADDRESSES.pool, CAMPUS_CRED_POOL_ABI, signer);
      if (mode === "deposit") {
        const token = new ethers.Contract(CONTRACT_ADDRESSES.mockUsdc, MOCK_USDC_ABI, signer);
        const currentBalance: bigint = await token.balanceOf(address);
        if (parsed > currentBalance) throw new Error("Insufficient MockUSDC balance for this deposit.");
        const approval = await token.approve(CONTRACT_ADDRESSES.pool, parsed); setNotice("MockUSDC approval is pending in your wallet…"); await approval.wait();
        const tx = await pool.deposit(parsed); setTxHash(tx.hash); setNotice("Deposit submitted. Waiting for testnet confirmation…"); await tx.wait();
      } else {
        const tx = await pool.withdraw(parsed); setTxHash(tx.hash); setNotice("Withdrawal submitted. Waiting for testnet confirmation…"); await tx.wait();
      }
      setNotice(`${mode === "deposit" ? "Deposit" : "Withdrawal"} confirmed on the testnet.`); await refresh(); await refreshBalances();
    } catch (e) { setError(e instanceof Error ? e.message : "Transaction failed or was rejected."); }
    finally { setBusy(false); }
  }

  return <div className="space-y-7">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-cyan-300">Sponsor liquidity</p><h1 className="mt-1 text-3xl font-semibold text-white">Lender dashboard</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">Live pool balances, loan lifecycle totals, and contract event history on your selected EVM testnet.</p></div><button onClick={() => void refresh()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}/>Refresh chain</button></header>
    {(!isConnected || isDemoMode) && <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4"><p className="text-sm text-amber-100">{!isConnected ? "Connect a wallet to read live contract state and manage liquidity." : "Demo wallet is active. Connect MetaMask on a deployed testnet to see blockchain data."}</p><div className="flex gap-2">{!isConnected&&<button onClick={connect} className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950">Connect wallet</button>}<button onClick={connectDemo} className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-white">Demo preview</button></div></section>}
    {error&&<p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}{notice&&<p role="status" className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3 text-sm text-cyan-100">{notice} {txHash&&<span className="ml-2 break-all font-mono text-xs">{txHash}</span>}</p>}
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{metrics.map(m=><div key={m.name} className="rounded-xl border border-slate-800 bg-[#0D1320] p-4"><div className="flex items-center gap-2 text-xs text-slate-400"><span className={`h-2 w-2 rounded-full ${m.color}`}/>{m.name}</div><p className="mt-3 text-2xl font-semibold tabular-nums text-white">{formatUsdc(m.value)}<span className="ml-1 text-xs font-normal text-slate-500">mUSDC</span></p></div>)}</section>
    <section className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]"><div className="rounded-xl border border-slate-800 bg-[#0D1320] p-5"><h2 className="font-semibold text-white">Pool and loan summary</h2><div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 text-sm"><Summary label="Available pool balance" value={`${formatUsdc(data.available)} mUSDC`}/><Summary label="Locked in loans" value={`${formatUsdc(data.locked)} mUSDC`}/><Summary label="Your supplied balance" value={`${formatUsdc(data.lenderShare)} mUSDC`}/><Summary label="Expected repayment outstanding" value={`${formatUsdc(data.expected)} mUSDC`}/><Summary label="Active loans" value={String(data.activeCount)}/><Summary label="Completed loans" value={String(data.completedCount)}/><Summary label="Overdue loans" value={String(data.overdueCount)}/><Summary label="Defaulted loans" value={String(data.defaultedCount)}/><Summary label="Completed loan principal" value={`${formatUsdc(data.completed)} mUSDC`}/><Summary label="Overdue loan principal" value={`${formatUsdc(data.overdue)} mUSDC`}/><Summary label="Protocol fees collected" value={`${formatUsdc(data.fees)} mUSDC`}/><Summary label="Total repayment events" value={`${formatUsdc(data.repaid)} mUSDC`}/></div></div>
    <div className="rounded-xl border border-slate-800 bg-[#0D1320] p-5"><div className="flex items-center gap-2"><Landmark className="h-5 w-5 text-cyan-300"/><h2 className="font-semibold text-white">Manage liquidity</h2></div><div className="mt-4 flex gap-2"><button onClick={()=>setMode("deposit")} className={`rounded-lg px-3 py-2 text-sm ${mode==="deposit"?"bg-emerald-400 font-semibold text-slate-950":"bg-slate-800 text-slate-300"}`}><ArrowDownToLine className="mr-1 inline h-4 w-4"/>Deposit</button><button onClick={()=>setMode("withdraw")} className={`rounded-lg px-3 py-2 text-sm ${mode==="withdraw"?"bg-cyan-300 font-semibold text-slate-950":"bg-slate-800 text-slate-300"}`}><ArrowUpFromLine className="mr-1 inline h-4 w-4"/>Withdraw</button></div><form onSubmit={transact} className="mt-4 space-y-3"><label className="block text-xs text-slate-400">Amount · wallet balance {formatUsdc(usdcBalance)} mUSDC<input type="number" min="0.01" step="0.01" max={mode==="withdraw"?formatUsdc(maxWithdraw):undefined} value={amount} onChange={e=>setAmount(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-lg text-white"/></label>{mode==="withdraw"&&<p className="text-xs text-slate-400">Withdrawable now: <span className="text-cyan-200">{formatUsdc(maxWithdraw)} mUSDC</span> (limited by your share and unlocked pool balance)</p>}<button disabled={busy||!canRead} className="w-full rounded-lg bg-emerald-400 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50">{busy?"Confirming transaction…":mode==="deposit"?"Approve and deposit MockUSDC":"Withdraw available liquidity"}</button><p className="text-xs text-slate-500">Wallet balance is read from the MockUSDC contract. Deposits and withdrawals require MetaMask confirmation.</p></form></div></section>
    <section className="rounded-xl border border-slate-800 bg-[#0D1320] p-5"><h2 className="font-semibold text-white">Recent contract events</h2>{loading?<p className="mt-4 text-sm text-slate-400">Reading events from the selected network…</p>:data.events.length===0?<p className="mt-4 text-sm text-slate-400">No indexed protocol events found in the scanned block range.</p>:<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="pb-3">Event</th><th className="pb-3">Loan</th><th className="pb-3">Amount</th><th className="pb-3">Block</th><th className="pb-3">Transaction</th></tr></thead><tbody className="divide-y divide-slate-800">{data.events.map((ev,i)=><tr key={`${ev.hash}-${i}`}><td className="py-3 text-slate-200">{ev.kind}</td><td className="py-3 text-slate-400">{ev.loanId?`#${ev.loanId}`:"—"}</td><td className="py-3 tabular-nums text-white">{ev.amount?formatUsdc(ev.amount):"—"}</td><td className="py-3 text-slate-400">{ev.blockNumber}</td><td className="py-3"><a target="_blank" rel="noreferrer" href={`${SUPPORTED_TESTNETS[Number(process.env.NEXT_PUBLIC_CHAIN_ID||11155111)]?.explorerUrl}/tx/${ev.hash}`} className="inline-flex items-center gap-1 text-cyan-300">{ev.hash.slice(0,10)}… <ExternalLink className="h-3 w-3"/></a></td></tr>)}</tbody></table></div>}</section>
    <p className="flex items-center gap-2 text-xs text-slate-500"><Wallet className="h-4 w-4"/>All figures are read from deployed testnet contracts. No seeded pool metrics are shown.</p>
  </div>;
}
function Summary({label,value}:{label:string;value:string}){return <div><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-medium tabular-nums text-slate-100">{value}</p></div>}
