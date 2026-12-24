"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerStudent } from "@/lib/api";
import { useWallet } from "@/context/WalletContext";

export default function ConsentPage() {
  const { address, isConnected, connect } = useWallet();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (!address || !accepted) return;
    setBusy(true); setError("");
    try { await registerStudent({ walletAddress: address, collegeEmail: email, consentAccepted: true }); router.push("/verify"); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save consent."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-xl space-y-5 py-8"><div><p className="text-sm text-emerald-400">Step 2 of 4</p><h1 className="mt-2 text-3xl font-semibold text-white">Consent for mock verification</h1><p className="mt-2 text-slate-400">Your college email is checked for the demo and discarded. It is not placed on-chain.</p></div>{!isConnected ? <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-amber-100">Connect a wallet before giving consent.<button onClick={connect} className="ml-3 underline">Connect</button></div> : <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-800 bg-[#0D1320] p-6"><label className="block text-sm text-slate-300">College email (used for this mock check)<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@college.edu" className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-white"/></label><label className="flex gap-3 rounded-lg border border-slate-800 bg-slate-900 p-4 text-sm text-slate-300"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} className="mt-1 accent-emerald-400"/>I agree to the mock college verification and understand this demo stores only my wallet, consent status, verification status, and limited application metadata.</label>{error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}<button disabled={busy||!accepted} className="w-full rounded-lg bg-emerald-400 py-3 font-semibold text-slate-950 disabled:opacity-50">{busy?"Saving consent…":"Accept and continue"}</button><Link href="/connect" className="block text-center text-sm text-slate-400">Back to wallet</Link></form>}</div>;
}
