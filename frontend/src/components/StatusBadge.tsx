import React from "react";

const STATUS_STYLES: Record<string, { badge: string; dot: string }> = {
  ACTIVE: {
    badge: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25",
    dot: "bg-emerald-400",
  },
  COMPLETED: {
    badge: "bg-sky-500/10 text-sky-300 border-sky-500/25",
    dot: "bg-sky-400",
  },
  CONFIRMED: {
    badge: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25",
    dot: "bg-emerald-400",
  },
  APPROVED: {
    badge: "bg-indigo-500/10 text-indigo-300 border-indigo-500/25",
    dot: "bg-indigo-400",
  },
  DISBURSED: {
    badge: "bg-cyan-500/10 text-cyan-300 border-cyan-500/25",
    dot: "bg-cyan-400",
  },
  VERIFIED: {
    badge: "bg-teal-500/10 text-teal-300 border-teal-500/25",
    dot: "bg-teal-400",
  },
  REQUESTED: {
    badge: "bg-amber-500/10 text-amber-300 border-amber-500/25",
    dot: "bg-amber-400",
  },
  PENDING: {
    badge: "bg-amber-500/10 text-amber-300 border-amber-500/25",
    dot: "bg-amber-400",
  },
  OVERDUE: {
    badge: "bg-orange-500/10 text-orange-300 border-orange-500/25",
    dot: "bg-orange-400",
  },
  DEFAULTED: {
    badge: "bg-rose-500/10 text-rose-300 border-rose-500/25",
    dot: "bg-rose-400",
  },
  NONE: {
    badge: "bg-slate-800/80 text-slate-400 border-slate-700/80",
    dot: "bg-slate-500",
  },
};

export function StatusBadge({ status }: { status: string }) {
  const key = status.toUpperCase();
  const style = STATUS_STYLES[key] || STATUS_STYLES.NONE;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {key}
    </span>
  );
}
