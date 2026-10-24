"use client";
// Ranked standards for the clause and the site, each with its role and how it got here.
// Similarity is a cosine score from the build-time embeddings, never a confidence.
import { standard } from "@specsieve/engine/core";
import type { MatchHit } from "@specsieve/engine/types";
import { ANALYSIS, MATCH, STATS, sim } from "@/lib/engine";
import { cn } from "@/lib/utils";

const ROLE: Record<MatchHit["role"], string> = {
  product: "Product",
  "use-code": "Use code",
  "zone-code": "Zone code",
  "concrete-code": "Concrete code",
  "test-method": "Test method",
  supply: "Supply",
  installation: "Installation",
  "near-miss": "Near miss",
};

const VIA: Record<MatchHit["via"], string> = {
  text: "from the text",
  "use-walk": "from the use, not the text",
  zone: "from the city",
  cites: "cited by IS 13920",
};

export function EditionChip({ k }: { k: number }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-md border border-red/45 bg-red-wash px-2.5 py-1 font-mono text-[15px] text-red"
      style={{ opacity: k, transform: `scale(${0.92 + 0.08 * k})`, transformOrigin: "left center" }}
    >
      cited {ANALYSIS.cited.year}
      <span className="text-red/50">·</span>
      current {STATS.currentEdition}
      <span className="text-red/50">·</span>
      {STATS.amendmentCount} amendments
    </span>
  );
}

function Skeleton({ near }: { near: boolean }) {
  return (
    <li className={cn("rounded-md border px-4", near ? "border-transparent py-2" : "border-rule/70 bg-surface/60 py-3")}>
      <div className="h-[18px] w-[190px] rounded bg-rule/70" />
      {!near && <div className="mt-2.5 h-[13px] w-[72%] rounded bg-rule/45" />}
    </li>
  );
}

function Row({ h, shown, pulse, editionChip }: { h: MatchHit; shown: boolean; pulse: boolean; editionChip: number }) {
  const near = h.role === "near-miss";
  if (!shown) return <Skeleton near={near} />;
  // Rows the site walk added show why they are here. Only rows similarity chose show a score.
  const walked = h.via !== "text";
  return (
    <li
      className={cn(
        "relative grid grid-cols-[1fr_auto] items-start gap-x-4 rounded-md border px-4 transition-[background-color,border-color,box-shadow] duration-300",
        near ? "border-transparent py-1.5" : "border-rule bg-surface py-2.5",
        pulse && "border-blue/40 bg-blue-wash/60 shadow-[0_0_0_3px_rgba(29,78,216,0.10)]",
      )}
      style={{ animation: "rise-in 240ms var(--ease-out) both" }}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className={cn("tnum font-mono font-medium", near ? "text-[16px] text-muted" : "text-[18px] text-ink")}>
            {h.id}:{h.year}
          </span>
          {!near && <span className="font-sans text-[14px] font-semibold uppercase tracking-[0.08em] text-steel">{ROLE[h.role]}</span>}
          {near && <span className="font-sans text-[15px] text-muted">{standard(h.id).shortTitle}</span>}
        </div>
        {!near && <div className="mt-0.5 font-sans text-[15px] leading-snug text-muted">{h.title}</div>}
        {h.role === "product" && editionChip > 0 && (
          <div className="mt-2">
            <EditionChip k={editionChip} />
          </div>
        )}
      </div>
      {walked ? (
        <div className={cn("whitespace-nowrap pt-0.5 text-right font-serif text-[16px] italic", h.via === "use-walk" ? "text-blue" : "text-muted")}>
          {VIA[h.via]}
        </div>
      ) : (
        <div className={cn("tnum whitespace-nowrap pt-0.5 font-mono text-[15px]", near ? "text-muted/80" : "text-muted")}>
          match <span className={near ? "" : "text-ink"}>{sim(h.similarity)}</span>
        </div>
      )}
    </li>
  );
}

export function MatchList({ shown, pulseHit, editionChip }: { shown: number; pulseHit: string | null; editionChip: number }) {
  const hits = MATCH.sample.hits;
  const main = hits.filter((h) => h.role !== "near-miss");
  const near = hits.filter((h) => h.role === "near-miss");
  return (
    <div className="flex h-full flex-col">
      <header className="mb-3 flex items-baseline justify-between">
        <h3 className="font-serif text-[22px] font-semibold text-ink">Standards for this clause</h3>
        <span className="font-mono text-[14px] text-muted">{STATS.standardsInCatalogue} in catalogue</span>
      </header>
      <p className="helper mb-3 font-sans text-[14px] text-muted">
        Ranked by meaning with {MATCH.sample.hits.length ? "multilingual sentence embeddings" : "embeddings"}. Match is cosine similarity, not a probability.
        The site walk adds codes the text never names.
      </p>
      <ol className="space-y-2">
        {main.map((h, i) => (
          <Row key={h.id} h={h} shown={i < shown} pulse={pulseHit === h.id} editionChip={editionChip} />
        ))}
      </ol>
      <div className={cn("mb-1 mt-3 flex items-center gap-3", shown <= main.length && "invisible")}>
        <span className="smallcaps">Close in meaning, other products</span>
        <span className="h-px flex-1 bg-rule" />
      </div>
      <ol className="space-y-0">
        {near.map((h, i) => (
          <Row key={h.id} h={h} shown={main.length + i < shown} pulse={false} editionChip={0} />
        ))}
      </ol>
    </div>
  );
}
