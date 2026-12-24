"use client";

import React, { useEffect, useState } from "react";
import { History, Search, ExternalLink, Copy, Check } from "lucide-react";
import { getTransactions } from "@/lib/api";
import { formatUsdc, getExplorerTxUrl, shortenAddress } from "@/lib/contracts";
import { ProtocolTransaction, TransactionType } from "@/types";
import { StatusBadge } from "@/components/StatusBadge";
import { useWallet } from "@/context/WalletContext";

const FILTERS: Array<{ label: string; value: "ALL" | TransactionType }> = [
  { label: "All", value: "ALL" },
  { label: "Deposits", value: "DEPOSIT" },
  { label: "Withdrawals", value: "WITHDRAW" },
  { label: "Disbursements", value: "DISBURSEMENT" },
  { label: "Repayments", value: "REPAYMENT" },
  { label: "Defaults", value: "DEFAULT" },
];

export default function TransactionsPage() {
  const { chainId } = useWallet();
  const [transactions, setTransactions] = useState<ProtocolTransaction[]>([]);
  const [source, setSource] = useState<"api" | "demo">("demo");
  const [filter, setFilter] = useState<"ALL" | TransactionType>("ALL");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    getTransactions().then((res) => {
      setTransactions(res.transactions);
      setSource(res.source);
    });
  }, []);

  const filtered = transactions.filter((tx) => {
    if (filter !== "ALL" && tx.type !== filter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        tx.walletAddress.toLowerCase().includes(q) ||
        tx.txHash.toLowerCase().includes(q) ||
        (tx.note && tx.note.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleCopyHash = (id: string, hash: string) => {
    navigator.clipboard?.writeText(hash);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white flex items-center gap-2">
            <History className="h-6 w-6 text-emerald-400" />
            Protocol Transaction Ledger
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Audit trail of testnet pool deposits, loan disbursements, repayments, and defaults.
          </p>
        </div>
        <span className="rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1 text-xs text-slate-400">
          Feed: <strong className="text-emerald-400 uppercase font-mono">{source}</strong>
        </span>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filter === f.value
                  ? "bg-emerald-500 text-slate-950 font-semibold"
                  : "border border-slate-800 bg-slate-900/60 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search address or tx hash..."
            className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#0D1320] shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-900/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-5 py-3.5">Type</th>
              <th className="px-5 py-3.5">Wallet</th>
              <th className="px-5 py-3.5 text-right">Amount</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Tx Hash</th>
              <th className="px-5 py-3.5">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                  No matching transactions found for the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((tx) => {
                const explorerUrl = getExplorerTxUrl(chainId, tx.txHash);
                return (
                  <tr key={tx.id} className="hover:bg-slate-800/30 transition">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-white text-xs tracking-wide">{tx.type}</div>
                      {tx.note && <div className="text-[11px] text-slate-500 mt-0.5">{tx.note}</div>}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-300 tabular-nums">
                      {shortenAddress(tx.walletAddress)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold text-white tabular-nums">
                      {formatUsdc(tx.amount)} USDC
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-cyan-300 tabular-nums">
                      <div className="inline-flex items-center gap-2">
                        {explorerUrl ? (
                          <a
                            href={explorerUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            {shortenAddress(tx.txHash)}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span>{shortenAddress(tx.txHash)}</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyHash(tx.id, tx.txHash)}
                          className="text-slate-500 hover:text-slate-300 transition"
                          title="Copy transaction hash"
                        >
                          {copiedId === tx.id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-400 tabular-nums">
                      {new Date(tx.timestamp).toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
