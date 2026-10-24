"use client";
// Scene 05 in film mode, the fix pass. The same bars as the hero, with the six gaps listed beside
// them. Each fix lands at its time, ticks its gap and shows its source. At the grade fix the
// clause's phrase is struck for the one grade the solver picks, every other bar drops out, and
// the survivor stretches past the line in green. Both counters come from the live solver.
import type { GapId } from "@specsieve/engine/types";
import { ANALYSIS, BEFORE, FIX_ORDER, STATS, counts, solveSample } from "@/lib/engine";
import { easeInOut, easeOut, win } from "@/lib/clock";
import { ADMITTED, Bars, CHIP_H, Count, GradeChip, LABEL_X, LINE_X, Mark, PX_PER_PCT, ROW_Y, SHORT, ZERO_X, promised, type BarState } from "./bars";

/** When each fix lands, in the solver's FIX_ORDER. */
export const FIX_AT = [3.0, 8.6, 10.6, 11.4, 12.4, 13.4];
export const GRADE_FIX = FIX_ORDER.indexOf("fix-grade");
export const STEPS = FIX_AT.map((_, i) => counts(solveSample(FIX_ORDER.slice(0, i + 1))));
const START = counts(BEFORE);
const SURVIVOR = solveSample([...FIX_ORDER]).admitted[0];

/** Plain words for each gap, and the source its fix cites. Clause numbers wait for scene 07. */
const GAPS: { id: GapId; fix: (typeof FIX_ORDER)[number]; label: string; source: string }[] = [
  { id: "edition", fix: "fix-edition", label: `${STATS.currentEdition} edition`, source: "IS 1786" },
  { id: "grade", fix: "fix-grade", label: `Grade ${STATS.fixedGrade}`, source: "IS 13920" },
  { id: "ratio", fix: "fix-ratio", label: "Strength ratio", source: "IS 13920" },
  { id: "overstrength", fix: "fix-overstrength", label: "Strength cap", source: "IS 13920" },
  { id: "agt-test", fix: "fix-agt", label: "Stretch test", source: "IS 1786" },
  { id: "certification", fix: "fix-certification", label: "BIS licence", source: `Steel order ${STATS.qcoYear}` },
];

/** A counter that rolls from step to step, as the fixes land. */
function rolled(t: number, start: number, values: number[]) {
  let v = start;
  for (let i = 0; i < FIX_AT.length; i++) {
    const k = easeOut(win(t, FIX_AT[i], 0.6));
    if (k <= 0) break;
    v = Math.round(v + (values[i] - v) * k);
  }
  return v;
}

export function FixPass({ t }: { t: number }) {
  const intro = easeOut(win(t, 0, 0.5));
  const landed = FIX_AT.map((at) => easeOut(win(t, at, 0.35)));
  const g = FIX_AT[GRADE_FIX];
  const strike = easeInOut(win(t, g, 0.4));
  const insert = easeOut(win(t, g + 0.35, 0.4));
  const centre = easeInOut(win(t, g + 1.2, 1.0));
  const fromIn = easeOut(win(t, 13.9, 0.5));
  const push = 1 + 0.02 * easeInOut(win(t, 0, 21));

  const fixed = t >= g;
  const bars: BarState[] = ADMITTED.map((gr, r) => {
    const leaveOrder = ADMITTED.filter((x) => x !== SURVIVOR).indexOf(gr);
    const leave = gr === SURVIVOR ? 0 : easeInOut(win(t, g + 0.2 + leaveOrder * 0.1, 0.5));
    const y = gr === SURVIVOR ? ROW_Y(r) + (ROW_Y(3.5) - ROW_Y(r)) * centre : ROW_Y(r) + 70 * leave;
    return {
      g: gr,
      y,
      stretch: promised(gr),
      rod: 1,
      tone: gr === SURVIVOR && fixed ? "green" : SHORT.includes(gr) ? "red" : "steel",
      opacity: 1 - leave,
    };
  });

  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      <div className="absolute inset-0" style={{ transform: `scale(${push})`, transformOrigin: "800px 470px" }}>
        <h2 className="absolute left-[84px] top-[40px] font-serif text-[36px] font-semibold text-ink">SpecSieve rewrites clause 4.2</h2>
        {/* the grade phrase as a tracked change */}
        <div className="absolute flex items-baseline gap-4 font-serif text-[28px]" style={{ left: 84, top: 98, opacity: intro }}>
          <span className="relative text-red">
            {ANALYSIS.gradePhrase.text}
            <span className="absolute left-0 top-1/2 h-[2.5px] bg-red" style={{ width: `${strike * 100}%` }} />
          </span>
          <span className="font-semibold text-green" style={{ opacity: insert, transform: `translateY(${(1 - insert) * 6}px)` }}>
            {STATS.fixedGrade}
          </span>
        </div>

        {/* bar labels, in their rows */}
        {bars.map((b) => (
          <GradeChip
            key={b.g}
            g={b.g}
            tone={b.tone === "green" ? "green" : b.tone === "red" ? "red" : "ink"}
            style={{ left: LABEL_X, top: b.y - CHIP_H / 2, opacity: b.opacity }}
          />
        ))}

        <Bars bars={bars} line={1} zero={1} />
        <div className="absolute -translate-x-1/2 whitespace-nowrap font-sans text-[17px] text-muted" style={{ left: ZERO_X, top: ROW_Y(0) - 90 }}>
          before the pull
        </div>
        <div className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: LINE_X, top: ROW_Y(0) - 124 }}>
          <span className="tnum font-serif text-[32px] font-semibold text-ink">{STATS.elongationMin.toFixed(1)}&nbsp;%</span>
          <span className="ml-2 font-sans text-[20px] text-ink">needed</span>
        </div>
        {/* the survivor's promise, past the line */}
        <div
          className="tnum absolute w-[80px] -translate-x-1/2 text-center font-mono text-[21px] font-semibold text-green"
          style={{ left: ZERO_X + PX_PER_PCT * promised(SURVIVOR) + 13, top: ROW_Y(3.5) - 44, opacity: easeOut(win(t, g + 2.2, 0.4)) }}
        >
          {promised(SURVIVOR).toFixed(1)}
        </div>

        {/* the two counts */}
        <div className="absolute flex flex-col gap-6" style={{ left: 1190, top: 178, opacity: intro }}>
          <Count
            value={rolled(
              t,
              START.admitted,
              STEPS.map((s) => s.admitted),
            )}
            label="grades admitted"
            tone={t >= g + 0.6 ? "green" : "ink"}
            k={1}
            from={fromIn > 0 ? START.admitted : undefined}
          />
          <Count
            value={rolled(
              t,
              START.gaps,
              STEPS.map((s) => s.gaps),
            )}
            label="open gaps"
            tone={t >= FIX_AT[5] + 0.6 ? "green" : "red"}
            k={1}
            from={fromIn > 0 ? START.gaps : undefined}
          />
        </div>

        {/* the six gaps, each ticking as its fix lands, with the source it cites */}
        <div className="absolute flex w-[326px] flex-col gap-3" style={{ left: 1190, top: 468 }}>
          {GAPS.map((gp, i) => {
            const k = landed[FIX_ORDER.indexOf(gp.fix)] ?? 0;
            const rowIn = easeOut(win(t, 0.5 + i * 0.1, 0.4));
            return (
              <div key={gp.id} className="flex items-center gap-3" style={{ opacity: rowIn, transform: `translateX(${(1 - rowIn) * 12}px)` }}>
                <span className="relative flex h-[26px] w-[26px] shrink-0 items-center justify-center">
                  <span className="absolute inset-[3px] rounded-full border-2 border-red" style={{ opacity: 1 - k }} />
                  <span className="absolute" style={{ opacity: k, transform: `scale(${0.6 + 0.4 * k})` }}>
                    <Mark ok size={26} />
                  </span>
                </span>
                <span className="whitespace-nowrap font-sans text-[20px] font-medium" style={{ color: k > 0.5 ? "var(--ink)" : "var(--red)" }}>
                  {gp.label}
                </span>
                <span
                  className="ml-auto whitespace-nowrap rounded border border-blue/35 bg-blue-wash px-1.5 py-0.5 font-mono text-[15px] text-blue"
                  style={{ opacity: k, transform: `translateX(${(1 - k) * 10}px)` }}
                >
                  {gp.source}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
