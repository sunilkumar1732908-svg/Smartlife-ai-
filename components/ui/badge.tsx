import React from "react";
import { cn } from "@/lib/utils/cn";

type BadgeTone =
  | "neutral"
  | "indigo"
  | "cyan"
  | "emerald"
  | "amber"
  | "rose"
  | "violet";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-slate-500/15 text-[var(--text-secondary)] border-slate-500/25",
    indigo: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
    cyan: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    emerald: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    amber: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    rose: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    violet: "bg-violet-500/15 text-violet-400 border-violet-500/30",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
