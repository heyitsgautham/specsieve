"use client";
// What IS 1786 cites in its clause 2, and the codes that cite it back in BIS cross-reference
// data, with the cited edition beside the latest one. Newer editions show in amber.
import { ALLIED_GROUP_LABEL } from "@specsieve/engine/core";
import type { AlliedRow } from "@specsieve/engine/types";
import { ALLIED, STATS } from "@/lib/engine";
import { cn } from "@/lib/utils";

const EDGE: Record<AlliedRow["edge"], string> = { cites: "IS 1786 cites it", "cited-by": "it cites IS 1786", both: "both ways" };
const GROUPS = ["test-method", "supply", "use-code", "installation"] as const;

export function AlliedTable({ shown, amber }: { shown: number; amber: boolean }) {
  let n = 0;
  return (
    <div className="flex h-full flex-col">
      <header className="mb-2 flex items-baseline justify-between gap-4">
        <h3 className="font-serif text-[22px] font-semibold text-ink">Allied standards for IS 1786</h3>
        <span
          className="tnum whitespace-nowrap rounded-md border border-gold/50 bg-gold-wash px-2.5 py-1 font-mono text-[15px] text-gold"
          style={{ opacity: amber ? 1 : 0, transition: "opacity 240ms" }}
        >
          {STATS.newerEditions} cited in older editions
        </span>
      </header>
      <blockquote className="mb-3 border-l-2 border-gold/60 pl-3 font-serif text-[17px] italic leading-snug text-ink/80">
        Parties are {`"encouraged to investigate the possibility of applying the most recent editions of the standards indicated."`}
        <span className="not-italic text-muted"> IS 1786, clause 2</span>
      </blockquote>
      <div className="grid grid-cols-[150px_1fr_64px_72px] gap-x-3 border-b border-rule pb-1.5 font-sans text-[14px] font-semibold uppercase tracking-[0.08em] text-muted">
        <span>Standard</span>
        <span>Title</span>
        <span className="text-right">Cited</span>
        <span className="text-right">Latest</span>
      </div>
      {GROUPS.map((group) => {
        const rows = ALLIED.filter((r) => r.group === group);
        if (!rows.length) return null;
        const headShown = n++ < shown;
        return (
          <div key={group}>
            <div className={cn("pb-0.5 pt-2.5 font-serif text-[16px] italic text-steel", !headShown && "invisible")}>{ALLIED_GROUP_LABEL[group]}</div>
            {rows.map((r) => {
              const vis = n++ < shown;
              const hot = r.newer && amber;
              return (
                <div
                  key={r.id}
                  className={cn(
                    "grid grid-cols-[150px_1fr_64px_72px] items-baseline gap-x-3 rounded px-1 py-[5px] transition-colors duration-300",
                    hot && "bg-gold-wash",
                    !vis && "invisible",
                  )}
                  style={vis ? { animation: "rise-in 220ms var(--ease-out) both" } : undefined}
                >
                  <span className="tnum font-mono text-[15px] text-ink">{r.id}</span>
                  <span className="font-sans text-[15px] leading-snug text-ink/85" title={`${r.title}. ${EDGE[r.edge]}.`}>
                    {r.shortTitle}
                  </span>
                  <span className="tnum text-right font-mono text-[15px] text-muted">{r.citedYear ?? "·"}</span>
                  <span className={cn("tnum text-right font-mono text-[15px]", hot ? "font-bold text-gold" : "text-ink")}>{r.latestYear ?? "by part"}</span>
                </div>
              );
            })}
          </div>
        );
      })}
      <p
        className="mt-4 border-t border-rule pt-3 font-sans text-[15px] leading-snug text-muted"
        style={{ opacity: shown > 12 ? 1 : 0, transition: "opacity 240ms" }}
      >
        Cited years from IS 1786 clause 2 as Amendment 4 rewrote it. A dot marks a code that cites IS 1786, per BIS cross-reference data. IS 228 is a series,
        and each part carries its own year. IS 2062 stays off while its latest edition is unsettled.
      </p>
    </div>
  );
}
