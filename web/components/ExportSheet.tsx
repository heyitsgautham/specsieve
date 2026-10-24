"use client";
// The clause as SpecSieve exports it, the tracked changes that made it, and the checks a
// person still owes, since a clause can only ask for what someone then verifies.
import { useState } from "react";
import { buildFixes } from "@specsieve/engine/core";
import { Button } from "@/components/ui/button";
import { AFTER, SAMPLE, solveSample } from "@/lib/engine";
import type { WsState } from "@/lib/scenes";

const FIXES = buildFixes(SAMPLE.clauseText).fixes;

const OWED = [
  "A structural engineer confirms the frame is RC and which members resist seismic force, since IS 13920 cl 5.3 covers that steel.",
  "Stores checks the licence scope on BIS Care at delivery, for the grade and size delivered.",
  "Each heat comes with its mill test certificate, and the purchaser tests total elongation at maximum force as the clause now asks.",
];

export function ExportSheet({ state }: { state: WsState }) {
  const s = solveSample(state.applied);
  const done = s.gaps.length === 0;
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto pr-1">
      <header className="flex items-baseline justify-between">
        <h3 className="font-serif text-[22px] font-semibold text-ink">Export</h3>
        <span className="font-mono text-[14px] text-muted">{done ? "every written check met" : `${s.gaps.length} gaps still open`}</span>
      </header>
      <article className="rounded-md border border-rule bg-paper px-6 py-5">
        <p className="font-serif text-[18px] leading-[1.65] text-ink">{s.clauseText}</p>
        <div className="mt-4 flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void navigator.clipboard?.writeText(s.clauseText).then(() => setCopied(true));
            }}
          >
            {copied ? "Copied" : "Copy clause"}
          </Button>
          <span className="font-sans text-[14px] text-muted">
            {done ? "Meets every written check. Not a compliance certificate." : "Apply the open fixes to finish the clause."}
          </span>
        </div>
      </article>
      <section>
        <div className="smallcaps mb-2">What changed</div>
        <ol className="space-y-1.5">
          {state.applied.length === 0 && <li className="font-sans text-[15px] text-muted">No changes applied yet. Apply fixes from the gap list.</li>}
          {FIXES.filter((f) => state.applied.includes(f.id)).map((f) => (
            <li key={f.id} className="flex items-baseline justify-between gap-3 font-sans text-[15px] text-ink">
              <span>{solveSample([]).gaps.find((g) => g.id === f.gapId)?.title}</span>
              <span className="cite-chip">{f.label}</span>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <div className="smallcaps mb-2">Checks a person still owes</div>
        <ul className="list-disc space-y-1.5 pl-5 font-sans text-[15px] leading-snug text-ink">
          {OWED.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </section>
      <p className="font-sans text-[14px] text-muted">
        As it reads now, the clause admits {s.admitted.length === 1 ? s.admitted[0] : `${s.admitted.length} grades, ${s.admitted.join(", ")}`}. With every fix,
        it admits {AFTER.admitted.join(", ")} only.
      </p>
    </div>
  );
}
