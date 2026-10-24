"use client";
// Every edition and amendment of the product standard, with the one the clause cites in red
// and the current one in green. Data from the IS 1786 foreword and amendment headers.
import { standard } from "@specsieve/engine/core";
import { ANALYSIS } from "@/lib/engine";
import { cn } from "@/lib/utils";

const ORDINAL = ["First published", "First revision", "Second revision", "Third revision", "Fourth revision", "Fifth revision"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtIssued = (iso: string) => {
  const [y, m] = iso.split("-");
  return m ? `${MONTH[Number(m) - 1]} ${y}` : y;
};

export function EditionTimeline({ k }: { k: number }) {
  const rec = standard(ANALYSIS.cited.id);
  const rows = [
    ...rec.editions.map((y, i) => ({
      key: `e${y}`,
      when: String(y),
      what: ORDINAL[i] ?? "Revision",
      tone: y === ANALYSIS.cited.year ? "red" : y === rec.year ? "green" : "plain",
      note: y === ANALYSIS.cited.year ? "cited" : y === rec.year ? "current" : "",
    })),
    ...rec.amendments.map((a) => ({ key: `a${a.no}`, when: fmtIssued(a.issued), what: `Amendment ${a.no}`, tone: "amd", note: a.no === 3 ? "11 grades" : "" })),
  ];
  return (
    <section className="rounded-lg border border-rule bg-surface">
      <header className="flex items-baseline justify-between border-b border-rule px-4 py-2.5">
        <span className="smallcaps text-ink">{rec.id} editions</span>
        <span className="font-mono text-[14px] text-muted">{rec.committee}</span>
      </header>
      <ol className="relative px-4 py-3">
        <span className="absolute bottom-5 left-[27px] top-5 w-px bg-rule-strong" />
        {rows.map((r, i) => (
          <li
            key={r.key}
            className="relative flex items-baseline gap-3 py-[5px]"
            style={{ opacity: k > 0 ? 1 : 0.18, transition: `opacity 240ms var(--ease-out) ${i * 60}ms` }}
          >
            <span
              className={cn(
                "relative z-10 mt-[3px] h-[11px] w-[11px] shrink-0 self-start rounded-full border-2 bg-surface",
                r.tone === "red"
                  ? "border-red bg-red"
                  : r.tone === "green"
                    ? "border-green bg-green"
                    : r.tone === "amd"
                      ? "border-steel"
                      : "border-steel bg-steel",
              )}
            />
            <span
              className={cn("tnum w-[78px] shrink-0 font-mono text-[15px]", r.tone === "red" ? "text-red" : r.tone === "green" ? "text-green" : "text-ink")}
            >
              {r.when}
            </span>
            <span className="min-w-0 font-sans text-[15px] leading-snug text-ink">
              {r.what}
              {r.note && (
                <span className={cn("ml-1.5 font-medium", r.tone === "red" ? "text-red" : r.tone === "green" ? "text-green" : "text-muted")}>{r.note}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
