import React from "react";

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-black/30 font-mono text-[11px] text-cyan-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MarkdownRenderer({ content }: { content: string }) {
  const blocks = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
      {blocks.map((block, bIdx) => {
        if (block.startsWith("```") && block.endsWith("```")) {
          const codeBody = block.replace(/^```[^\n]*\n?/, "").replace(/```$/, "");
          return (
            <pre
              key={bIdx}
              className="p-3 rounded-xl bg-slate-950/80 border border-[var(--border-subtle)] overflow-x-auto font-mono text-xs text-cyan-200"
            >
              <code>{codeBody}</code>
            </pre>
          );
        }

        const lines = block.split("\n");
        return (
          <div key={bIdx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              if (!line.trim()) return <div key={lIdx} className="h-1" />;
              if (line.startsWith("### ")) {
                return (
                  <h4
                    key={lIdx}
                    className="text-sm font-bold text-indigo-300 pt-1"
                  >
                    {renderInline(line.slice(4))}
                  </h4>
                );
              }
              if (line.startsWith("> ")) {
                return (
                  <blockquote
                    key={lIdx}
                    className="border-l-2 border-cyan-400/60 pl-3 text-xs text-[var(--text-muted)] italic"
                  >
                    {renderInline(line.slice(2))}
                  </blockquote>
                );
              }
              if (/^[-*]\s+/.test(line)) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-cyan-400 mt-1">•</span>
                    <span>{renderInline(line.replace(/^[-*]\s+/, ""))}</span>
                  </div>
                );
              }
              if (/^\d+\.\s+/.test(line)) {
                const num = line.match(/^(\d+\.)/)?.[1] ?? "";
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="font-mono text-xs text-indigo-400 mt-0.5">
                      {num}
                    </span>
                    <span>{renderInline(line.replace(/^\d+\.\s+/, ""))}</span>
                  </div>
                );
              }
              return <p key={lIdx}>{renderInline(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}
