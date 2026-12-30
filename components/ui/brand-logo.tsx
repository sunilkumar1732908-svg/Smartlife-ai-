import React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 p-[1px] shadow-lg shadow-indigo-500/25 shrink-0">
        <div className="w-full h-full rounded-[11px] bg-[#0B1224] flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-cyan-300" />
        </div>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-bold tracking-tight text-[var(--text-primary)]">
            SmartLife{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
              AI
            </span>
          </span>
          <span className="text-[10px] font-medium text-[var(--text-muted)] tracking-wide mt-0.5">
            Personal Life OS
          </span>
        </div>
      )}
    </div>
  );
}
