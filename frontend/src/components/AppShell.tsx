"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShieldCheck,
  HandCoins,
  CreditCard,
  Landmark,
  FlaskConical,
  History,
  Home,
  Wallet,
  Droplets,
  Menu,
  X,
  LogOut,
  CheckCircle2,
  Copy,
  Check,
} from "lucide-react";
import { useWallet } from "@/context/WalletContext";
import { shortenAddress, formatUsdc } from "@/lib/contracts";

const NAV_GROUPS = [
  {
    label: "Protocol",
    items: [{ href: "/", label: "Overview", icon: Home }],
  },
  {
    label: "Student Credit",
    items: [
      { href: "/student", label: "Student Dashboard", icon: LayoutDashboard },
      { href: "/verify", label: "Verification", icon: ShieldCheck },
      { href: "/loan/request", label: "Request Loan", icon: HandCoins },
      { href: "/loan/repay", label: "Repay Loan", icon: CreditCard },
    ],
  },
  {
    label: "Liquidity & Audit",
    items: [
      { href: "/lender", label: "Lender Pool", icon: Landmark },
      { href: "/transactions", label: "Transaction History", icon: History },
      { href: "/demo", label: "Interactive Demo", icon: FlaskConical },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  "/": "Protocol Overview",
  "/student": "Student Dashboard",
  "/connect": "Connect Wallet",
  "/consent": "Consent & Privacy",
  "/verify": "Student Verification",
  "/loan/request": "Request Loan",
  "/loan/status": "Loan Status",
  "/loan/repay": "Loan Repayment",
  "/lender": "Lender & Sponsor Pool",
  "/transactions": "Transaction Ledger",
  "/reputation": "Credit Reputation",
  "/demo": "Interactive Demo",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [faucetBusy, setFaucetBusy] = useState(false);
  const [faucetToast, setFaucetToast] = useState<string | null>(null);
  const [copiedAddr, setCopiedAddr] = useState(false);

  const {
    address,
    chainId,
    expectedChainId,
    expectedNetworkName,
    networkName,
    isTestnet,
    isWrongNetwork,
    isConnected,
    isConnecting,
    isDemoMode,
    usdcBalance,
    connect,
    disconnect,
    switchToTestnet,
    mintFaucet,
    error,
  } = useWallet();

  const handleFaucet = async () => {
    setFaucetBusy(true);
    setFaucetToast(null);
    const hash = await mintFaucet(1000);
    setFaucetBusy(false);
    if (hash) {
      setFaucetToast("+1,000 MockUSDC");
      setTimeout(() => setFaucetToast(null), 3500);
    }
  };

  const handleCopyAddress = () => {
    if (!address) return;
    navigator.clipboard?.writeText(address);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 1800);
  };

  const currentTitle = ROUTE_TITLES[pathname] || "CampusCred";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Testnet Prototype Strip */}
      <div className="bg-amber-50 border-b border-amber-200/80 px-4 py-2 text-center text-xs text-amber-900 flex items-center justify-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-amber-800">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Testnet Only
        </span>
        <span className="hidden sm:inline font-medium text-amber-800">
          Simulation environment using MockUSDC. No real funds or financial obligations are involved.
        </span>
      </div>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 bg-white">
          <div className="flex h-[72px] items-center gap-3 px-5 border-b border-slate-200">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm tracking-tight shadow-sm">
              CC
            </div>
            <div>
              <div className="text-base font-semibold tracking-tight text-slate-900">CampusCred</div>
              <div className="text-xs text-slate-500 font-medium">Student Micro-Credit</div>
            </div>
          </div>

          <nav className="flex-1 space-y-5 px-3 py-5 overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                        active
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-sm"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent"
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-emerald-600" />
                      )}
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active ? "text-emerald-600" : "text-slate-400 group-hover:text-slate-700"
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="p-4 border-t border-slate-200">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Environment</span>
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold tracking-wider text-emerald-800 font-mono">
                  {isDemoMode ? "DEMO" : "TESTNET"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                <span>Initial Limit</span>
                <span className="text-slate-800 font-mono font-semibold">500 USDC</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                <span>Term &amp; Grace</span>
                <span className="text-slate-800 font-mono font-semibold">30d / 7d</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 flex w-72 flex-col bg-[#0A0F1A] border-r border-slate-800">
              <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800">
                <span className="font-semibold text-white">CampusCred</span>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-5 px-3 py-5 overflow-y-auto">
                {NAV_GROUPS.map((group) => (
                  <div key={group.label} className="space-y-1">
                    <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                      {group.label}
                    </div>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                            active
                              ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                              : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-100"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* Main Column */}
        <div className="flex flex-1 flex-col min-w-0">
          {/* Top Navbar */}
          <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="text-base font-semibold text-slate-900 tracking-tight">
                {currentTitle}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {faucetToast && (
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 text-xs font-medium text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {faucetToast}
                </span>
              )}

              <button
                onClick={() => switchToTestnet(expectedChainId)}
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  isConnected && (!isTestnet || isWrongNetwork)
                    ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
                }`}
                title={`Expected: ${expectedNetworkName} (Chain ID ${expectedChainId})${chainId ? ` · Current: Chain ID ${chainId}` : ""}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isConnected
                      ? isTestnet && !isWrongNetwork
                        ? "bg-emerald-500"
                        : "bg-rose-500"
                      : "bg-slate-400"
                  }`}
                />
                {networkName}
              </button>

              {isConnected && (
                <>
                  <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs tabular-nums">
                    <span className="text-slate-400">USDC</span>
                    <span className="font-mono font-semibold text-white">
                      {formatUsdc(usdcBalance)}
                    </span>
                  </div>
                  <button
                    onClick={handleFaucet}
                    disabled={faucetBusy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 transition"
                    title="Mint 1,000 testnet MockUSDC"
                  >
                    <Droplets className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {faucetBusy ? "Minting..." : "Faucet"}
                    </span>
                  </button>
                </>
              )}

              {isConnected ? (
                <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/90 pl-2.5 pr-1 py-1">
                  <button
                    onClick={handleCopyAddress}
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-200 hover:text-white transition"
                    title="Copy wallet address"
                  >
                    {shortenAddress(address)}
                    {copiedAddr ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3 text-slate-500" />
                    )}
                  </button>
                  <button
                    onClick={disconnect}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
                    title="Disconnect wallet"
                    aria-label="Disconnect wallet"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={connect}
                  disabled={isConnecting}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition shadow-sm"
                >
                  <Wallet className="h-4 w-4" />
                  {isConnecting ? "Connecting..." : "Connect MetaMask"}
                </button>
              )}
            </div>
          </header>

          {error && (
            <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{error}</span>
              {isWrongNetwork && (
                <button
                  onClick={() => switchToTestnet(expectedChainId)}
                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 transition shrink-0"
                >
                  Switch to {expectedNetworkName}
                </button>
              )}
            </div>
          )}

          {/* Page Content */}
          <main className="flex-1 px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6 max-w-[1480px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
