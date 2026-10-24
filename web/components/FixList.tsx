"use client";
// The six gaps, in the order the fix pass closes them. Open gaps carry their cause and the
// clause behind it. In the app, each one applies or rejects its own tracked change.
import { BEFORE, solveSample } from "@/lib/engine";
import { FIX_ORDER } from "@specsieve/engine/core";
import type { WsState } from "@/lib/scenes";
import { cn } from "@/lib/utils";

export function FixList({
  state,
  film,
  onApply,
  onReject,
}: {
  state: WsState;
  film: boolean;
  onApply?: (id: string) => void;
  onReject?: (id: string) => void;
}) {
  const open = new Set(solveSample(state.applied).gaps.map((g) => g.id));
  return (
    <section className="rounded-lg border border-rule bg-surface" style={{ opacity: state.showGaps ? 1 : 0, transition: "opacity 260ms" }}>
      <header className="flex items-center justify-between border-b border-rule px-4 py-2.5">
        <span className="smallcaps text-ink">Gaps and fixes</span>
        {!film && onApply && open.size > 0 && (
          <button
            onClick={() => FIX_ORDER.forEach((f) => !state.applied.includes(f) && onApply(f))}
            className="rounded border border-green/50 px-2 py-0.5 font-sans text-[14px] font-medium text-green hover:bg-green-wash"
          >
            Apply all
          </button>
        )}
      </header>
      <ol>
        {BEFORE.gaps.map((g, i) => {
          const fixId = FIX_ORDER[i];
          const isOpen = open.has(g.id);
          return (
            <li key={g.id} className="flex gap-3 border-b border-rule/70 px-4 py-2.5 last:border-b-0">
              <span
                className={cn(
                  "mt-[3px] flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border-2 font-sans text-[13px] font-bold transition-colors duration-300",
                  isOpen ? "border-red text-red" : "border-green bg-green text-white",
                )}
                aria-label={isOpen ? "open" : "closed"}
              >
                {isOpen ? "" : "✓"}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className={cn("font-sans text-[16px] font-semibold transition-colors duration-300", isOpen ? "text-ink" : "text-muted")}>
                    {i + 1}. {g.title}
                  </span>
                  {!film && onApply && isOpen && (
                    <button onClick={() => onApply(fixId)} className="font-sans text-[14px] font-medium text-green underline-offset-2 hover:underline">
                      Apply fix
                    </button>
                  )}
                  {!film && onReject && !isOpen && state.applied.includes(fixId) && (
                    <button onClick={() => onReject(fixId)} className="font-sans text-[14px] text-muted underline-offset-2 hover:text-red hover:underline">
                      Reject
                    </button>
                  )}
                </div>
                {!film && <p className="mt-0.5 font-sans text-[14px] leading-snug text-muted">{g.detail}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
