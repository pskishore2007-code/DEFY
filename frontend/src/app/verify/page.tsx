"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Lock, CheckCircle2, ArrowRight, Mail, Copy, Check } from "lucide-react";
import { useWallet } from "@/context/WalletContext";
import { registerStudent, verifyStudent } from "@/lib/api";

export default function VerifyPage() {
  const { address, isConnected, connect, connectDemo } = useWallet();
  const [collegeEmail, setCollegeEmail] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [verificationToken, setVerificationToken] = useState("demo-token");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [verificationHash, setVerificationHash] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return;
    setErrMsg(null);
    setBusy(true);
    try {
      const res = await registerStudent({
        walletAddress: address,
        collegeEmail,
        consentAccepted,
      });
      setStatusMsg(res.message);
      setStep(2);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return;
    setErrMsg(null);
    setBusy(true);
    try {
      const res = await verifyStudent({
        walletAddress: address,
        verificationType: "college_email",
        verificationToken,
      });
      setVerificationHash(res.verificationHash);
      setStep(3);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const copyHash = () => {
    if (!verificationHash) return;
    navigator.clipboard?.writeText(verificationHash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1800);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Student Identity Verification
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Consent-based off-chain verification. Only a cryptographic hash is shared with the smart
          contract.
        </p>
      </div>

      {!isConnected ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-8 text-center space-y-4">
          <p className="text-sm text-slate-300">
            Connect your wallet to bind your off-chain student verification hash.
          </p>
          <div className="flex justify-center gap-3">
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
              Demo Wallet
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800/80 bg-[#0D1320] p-6 sm:p-8 space-y-6 shadow-sm">
          {/* Stepper */}
          <div className="grid grid-cols-3 gap-2 text-xs font-medium">
            {[
              { id: 1, label: "1. Consent & Email" },
              { id: 2, label: "2. Token Check" },
              { id: 3, label: "3. Verified Hash" },
            ].map((s) => (
              <div
                key={s.id}
                className={`rounded-lg border px-3 py-2 text-center transition ${
                  step >= s.id
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-slate-800 bg-slate-900/50 text-slate-500"
                }`}
              >
                {s.label}
              </div>
            ))}
          </div>

          {errMsg && (
            <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              {errMsg}
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleRegister} className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  College / University Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={collegeEmail}
                    onChange={(e) => setCollegeEmail(e.target.value)}
                    placeholder="alex.rivera@university.edu"
                    className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/50 p-4 cursor-pointer hover:border-slate-700 transition">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-600 text-emerald-500 focus:ring-emerald-500"
                />
                <span className="text-xs text-slate-300 leading-relaxed">
                  I consent to off-chain verification of my college enrollment status. I understand
                  my email and personal metadata remain strictly off-chain and only a one-way{" "}
                  <code className="text-emerald-400">verificationHash</code> is used on-chain.
                </span>
              </label>

              <button
                type="submit"
                disabled={busy || !consentAccepted}
                className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
              >
                {busy ? "Registering off-chain..." : "Submit Consent & Continue"}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerify} className="space-y-5">
              {statusMsg && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
                  {statusMsg}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Verification Token (Demo: <code className="text-emerald-400">demo-token</code>)
                </label>
                <input
                  type="text"
                  required
                  value={verificationToken}
                  onChange={(e) => setVerificationToken(e.target.value)}
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-4 py-2.5 text-sm font-mono text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
              >
                {busy ? "Generating Verification Hash..." : "Complete Verification"}
              </button>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-base font-semibold text-white">
                    Student Verified Off-Chain
                  </div>
                  <div className="text-xs text-slate-400">
                    Initial borrowing limit unlocked: 500.00 MockUSDC
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>On-Chain Verification Hash (bytes32)</span>
                  <button
                    type="button"
                    onClick={copyHash}
                    className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300"
                  >
                    {copiedHash ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedHash ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className="font-mono text-xs text-emerald-300 break-all">
                  {verificationHash}
                </div>
              </div>

              <Link
                href="/loan/request"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Proceed to Request Loan
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          <div className="flex items-center gap-2 border-t border-slate-800/80 pt-4 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Zero PII stored on-chain · Wallet: {address}</span>
          </div>
        </div>
      )}
    </div>
  );
}
