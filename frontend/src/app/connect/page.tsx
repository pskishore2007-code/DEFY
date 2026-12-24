"use client";

import Link from "next/link";
import { ArrowRight, Wallet, ShieldCheck } from "lucide-react";
import { useWallet } from "@/context/WalletContext";

export default function ConnectPage() {
  const { address, isConnected, isConnecting, connect, connectDemo, networkName } = useWallet();
  return <section className="mx-auto max-w-xl space-y-6 py-8">
    <div><p className="text-sm text-emerald-400">Your student journey</p><h1 className="mt-2 text-3xl font-semibold text-white">Connect your wallet</h1><p className="mt-2 text-slate-400">Your wallet identifies your testnet account. CampusCred never asks for a seed phrase or private key.</p></div>
    <div className="rounded-2xl border border-slate-800 bg-[#0D1320] p-6 space-y-5">
      {isConnected ? <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4"><p className="font-medium text-emerald-200">Wallet connected</p><p className="mt-1 break-all font-mono text-sm text-slate-300">{address}</p><p className="mt-1 text-xs text-slate-400">{networkName}</p></div> : <div className="flex gap-3 rounded-xl bg-slate-900 p-4"><Wallet className="h-5 w-5 text-emerald-400"/><p className="text-sm text-slate-300">Use MetaMask on an EVM testnet, or open demo mode for a guided preview.</p></div>}
      {!isConnected && <div className="grid gap-3 sm:grid-cols-2"><button onClick={connect} disabled={isConnecting} className="rounded-lg bg-emerald-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{isConnecting ? "Connecting…" : "Connect MetaMask"}</button><button onClick={connectDemo} className="rounded-lg border border-slate-700 px-4 py-3 font-medium text-white">Use demo wallet</button></div>}
      {isConnected && <Link href="/consent" className="flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-3 font-semibold text-slate-950">Continue to consent <ArrowRight className="h-4 w-4"/></Link>}
      <p className="flex gap-2 border-t border-slate-800 pt-4 text-xs text-slate-400"><ShieldCheck className="h-4 w-4 shrink-0 text-cyan-400"/>Use testnet assets only. No real money is involved.</p>
    </div>
  </section>;
}
