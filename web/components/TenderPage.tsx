"use client";
// Scene 02. How it is done today. A plain tender page, marked as our sample, where clause 4.2
// was copied from an earlier tender. The edition and the grade phrase take pale highlights.
import { ANALYSIS, SAMPLE } from "@/lib/engine";
import { easeInOut, easeOut, win } from "@/lib/clock";

function Marked({ text, k, tone }: { text: string; k: number; tone: "red" | "gold" }) {
  const color = tone === "red" ? "rgba(194,65,12,0.20)" : "rgba(161,98,7,0.22)";
  return (
    <span
      style={{
        backgroundImage: `linear-gradient(${color}, ${color})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${k * 100}% 100%`,
        boxDecorationBreak: "clone",
        WebkitBoxDecorationBreak: "clone",
        borderRadius: 3,
      }}
    >
      {text}
    </span>
  );
}

/** Clause 4.2 with the cited edition and the grade phrase marked, split at the parser's spans. */
function Clause42({ edition, grade }: { edition: number; grade: number }) {
  const text = SAMPLE.clauseText;
  const g = ANALYSIS.spans.find((s) => s.field === "grade")!;
  const c = ANALYSIS.spans.find((s) => s.field === "cited")!;
  const citeStart = text.lastIndexOf("IS ", c.start);
  return (
    <>
      {text.slice(0, g.start)}
      <Marked text={text.slice(g.start, g.end)} k={grade} tone="red" />
      {text.slice(g.end, citeStart)}
      <Marked text={text.slice(citeStart, c.end)} k={edition} tone="red" />
      {text.slice(c.end)}
    </>
  );
}

export function TenderPage({ t }: { t: number }) {
  const page = easeOut(win(t, 0, 0.8));
  const sweep = easeInOut(win(t, 1.5, 0.9));
  const stamp = easeOut(win(t, 3.4, 0.35));
  const edition = easeInOut(win(t, 6.4, 0.6));
  const grade = easeInOut(win(t, 8.6, 0.7));
  const push = 1 + 0.07 * easeInOut(win(t, 0.5, 12.5));
  const muted = "text-ink/45";

  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      <div className="absolute inset-0" style={{ transform: `scale(${push})`, transformOrigin: "50% 52%" }}>
        <div
          className="absolute left-1/2 top-[58px] w-[880px] -translate-x-1/2 rounded-sm border border-rule bg-surface px-[72px] pb-24 pt-14 shadow-[0_30px_60px_-40px_rgba(24,33,43,0.5)]"
          style={{ opacity: page, marginTop: (1 - page) * 30 }}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="smallcaps">Technical specifications, Volume II</div>
              <h2 className="mt-2 font-serif text-[27px] font-semibold leading-tight text-ink">New school block, ground and two floors, RC frame</h2>
            </div>
            <div className="mt-1 shrink-0 rounded border border-red/60 px-2.5 py-1 font-mono text-[15px] text-red">Sample written for this demo</div>
          </div>
          <div className="mt-8 border-t border-rule pt-6">
            <div className="smallcaps mb-4">Section 4. Materials</div>
            <div className="space-y-5 font-serif text-[20px] leading-[1.6]">
              <p className={muted}>4.1 Cement. Ordinary Portland cement of 43 grade, in sealed bags, from fresh stock not older than three months.</p>
              <div className="relative">
                <span
                  className="absolute -inset-x-3 -inset-y-1.5 rounded"
                  style={{ background: "rgba(161,98,7,0.09)", transformOrigin: "left", transform: `scaleX(${sweep})` }}
                />
                <p className="relative text-ink">
                  <Clause42 edition={edition} grade={grade} />
                </p>
                <div
                  className="absolute -right-12 top-[66px] rounded-[4px] border-[2.5px] border-red px-3 py-1.5 font-mono text-[17px] font-bold uppercase tracking-wide text-red"
                  style={{
                    opacity: stamp,
                    transform: `rotate(-7deg) scale(${1.35 - 0.35 * stamp})`,
                    background: "rgba(255,255,255,0.75)",
                  }}
                >
                  Copied from an earlier tender
                </div>
              </div>
              <p className={muted}>4.3 Coarse aggregate. Crushed stone of 20 mm nominal size, clean, hard and well graded.</p>
              <p className={muted}>4.4 Water. Clean water fit for drinking, for mixing and curing concrete.</p>
              <p className={muted}>4.5 Binding wire. Annealed mild steel wire, 1.0 mm, free from rust.</p>
            </div>
          </div>
          <div className="mt-6 font-sans text-[15px] text-muted">Illustrative format</div>
        </div>
      </div>
    </div>
  );
}
