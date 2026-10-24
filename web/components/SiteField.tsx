"use client";
// The site, typed in Hindi, and what the engine read from it. The city comes from the
// IS 1893 Annex E name table, the use from build-time embedding scores.
import { ANALYSIS, MATCH, SAMPLE, STATS, sim } from "@/lib/engine";
import type { WsState } from "@/lib/scenes";
import { cn } from "@/lib/utils";

export function ReadingChips({ shown, compact = false }: { shown: number; compact?: boolean }) {
  const top = MATCH.useScores[0];
  const chips: { k: string; v: React.ReactNode }[] = [
    { k: "Product", v: ANALYSIS.product },
    {
      k: "Use",
      v: (
        <>
          {ANALYSIS.site.use} <span className="tnum font-mono text-muted">match {sim(top.similarity)}</span>
        </>
      ),
    },
    {
      k: "City",
      v: (
        <>
          {ANALYSIS.site.city} <span className="font-deva text-muted">{ANALYSIS.site.cityMatchedOn}</span>
        </>
      ),
    },
    { k: `Zone ${STATS.zone}`, v: <span className="tnum font-mono">Z = {STATS.z.toFixed(2)}</span> },
  ];
  return (
    <div className={cn("flex flex-wrap", compact ? "gap-1.5" : "gap-2")}>
      {chips.map((c, i) => (
        <div
          key={c.k}
          className={cn("flex items-baseline gap-2 rounded-md border border-rule-strong bg-paper px-2.5 py-1.5", i >= shown && "invisible")}
          style={i < shown ? { animation: "rise-in 220ms var(--ease-out) both" } : undefined}
        >
          <span className="font-sans text-[14px] font-semibold uppercase tracking-[0.08em] text-muted">{c.k}</span>
          <span className="font-sans text-[16px] text-ink">{c.v}</span>
        </div>
      ))}
    </div>
  );
}

export function SiteField({ state, compact }: { state: WsState; compact: boolean }) {
  const typed = SAMPLE.siteText.slice(0, state.siteChars);
  const typing = state.siteChars > 0 && state.siteChars < SAMPLE.siteText.length;
  return (
    <section className="rounded-lg border border-rule bg-surface">
      <header className="flex items-center justify-between border-b border-rule px-5 py-3">
        <span className="smallcaps text-ink">Site and use</span>
        {compact ? (
          <span className="font-deva text-[17px] text-ink">{SAMPLE.siteText}</span>
        ) : (
          <span className="font-sans text-[15px] text-muted">any language</span>
        )}
      </header>
      <div className={cn("px-5 py-4", compact && "hidden")}>
        {!compact && (
          <div className="mb-3 flex min-h-[44px] items-center rounded-md border border-rule-strong bg-paper px-3.5 py-2 font-deva text-[21px] text-ink">
            {typed || <span className="font-sans text-[16px] italic text-muted/70">Where is it going, what is it for</span>}
            {typing && <span className="ml-0.5 inline-block h-6 w-[2px] bg-ink" style={{ animation: "caret 1s steps(1) infinite" }} />}
          </div>
        )}
        {!compact && <p className="helper -mt-1 mb-3 font-sans text-[14px] text-muted">{SAMPLE.siteGloss}, in Hindi. Our sample.</p>}
        <ReadingChips shown={state.chips} compact={compact} />
      </div>
    </section>
  );
}
