"use client";
// What the parser read from the clause, field by field, before any standard is consulted.
import { ANALYSIS, BEFORE } from "@/lib/engine";
import { cn } from "@/lib/utils";

export function ParsePanel({ shown }: { shown: number }) {
  const rows: [string, React.ReactNode, boolean][] = [
    [
      "Grade",
      <>
        {ANALYSIS.gradePhrase.base}
        {ANALYSIS.gradePhrase.orHigher ? " or higher, open-ended" : ""}
      </>,
      ANALYSIS.gradePhrase.orHigher,
    ],
    [
      "Standard",
      <>
        {ANALYSIS.cited.id}:{ANALYSIS.cited.year}
      </>,
      true,
    ],
    [
      "Sizes",
      <>
        {ANALYSIS.sizeMm[0]} mm to {ANALYSIS.sizeMm[1]} mm
      </>,
      false,
    ],
    ["Make", <>{ANALYSIS.makePhrase ?? "none"}, no mark named</>, BEFORE.gaps.some((g) => g.id === "certification")],
  ];
  return (
    <section className="rounded-lg border border-rule bg-surface">
      <header className="border-b border-rule px-5 py-3">
        <span className="smallcaps text-ink">What the clause says</span>
      </header>
      <dl className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-2 px-5 py-3.5">
        {rows.map(([k, v, flag], i) => (
          <div key={k} className={cn("contents", i >= shown && "[&>*]:invisible")}>
            <dt className="font-sans text-[15px] text-muted">{k}</dt>
            <dd className={cn("font-mono text-[15px]", flag ? "text-red" : "text-ink")}>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
