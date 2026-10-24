"use client";
// Scene 07 in film mode, how we built it. IS 1786 Table 3 as a grid with one cell per typed and
// tested value, ticking in a wave while the count rolls up, then the two sources whose clause
// numbers the earlier scenes left out, and the honest note that the clause is our sample.
import { TABLE3, rule } from "@specsieve/engine/core";
import { STATS } from "@/lib/engine";
import { easeInOut, easeOut, win } from "@/lib/clock";
import { Mark } from "./bars";

export const ROWS = TABLE3.length;
const COLS = Math.round(STATS.tableValuesTested / ROWS);
const CELL = 62;
const GAP = 7;
const TICK0 = 0.9;
const TICK_STEP = 0.3; // seconds between diagonals of the wave
const tickAt = (r: number, c: number) => TICK0 + (r + c) * TICK_STEP;
/** Moments in the scene, in seconds, shared with the numbers summary. */
export const BUILT_AT = { cardA: 6.6, cardB: 8.4, counted: tickAt(ROWS - 1, COLS - 1) };
const LO = rule("ts-ys-min").value as number;
const HI = rule("ts-ys-max").value as number;
const ELONG = rule("elongation-min").value as number;

export function Built({ t }: { t: number }) {
  const title = 1;
  const grid = easeOut(win(t, 0.3, 0.5));
  let ticked = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (t >= tickAt(r, c)) ticked++;
  const cardA = easeOut(win(t, BUILT_AT.cardA, 0.6));
  const cardB = easeOut(win(t, BUILT_AT.cardB, 0.6));
  const note = easeOut(win(t, 11.0, 0.5));
  const push = 1 + 0.025 * easeInOut(win(t, 0, 16));

  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      <div className="absolute inset-0" style={{ transform: `scale(${push})`, transformOrigin: "800px 450px" }}>
        <h2 className="absolute left-[84px] top-[40px] font-serif text-[36px] font-semibold text-ink" style={{ opacity: title }}>
          How we built it
        </h2>

        {/* IS 1786 Table 3, one cell per value */}
        <div className="absolute" style={{ left: 84, top: 140, opacity: grid }}>
          <div className="font-mono text-[22px] font-semibold text-ink">IS 1786:2008, Table 3</div>
          <div className="mt-1 font-sans text-[18px] text-muted">Amendment 3, March 2017</div>
          <div className="mt-5 grid" style={{ gridTemplateColumns: `repeat(${COLS}, ${CELL}px)`, gap: GAP }}>
            {Array.from({ length: ROWS * COLS }, (_, i) => {
              const r = Math.floor(i / COLS);
              const c = i % COLS;
              const k = easeOut(win(t, tickAt(r, c), 0.25));
              return (
                <div
                  key={i}
                  className="relative flex items-center justify-center rounded-[5px] border"
                  style={{
                    width: CELL,
                    height: CELL * 0.58,
                    borderColor: k > 0.5 ? "rgba(21,128,61,0.55)" : "var(--rule-strong)",
                    background: `rgba(21,128,61,${0.1 * k})`,
                  }}
                >
                  <span style={{ opacity: k, transform: `scale(${0.5 + 0.5 * k})` }}>
                    <Mark ok size={20} />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="absolute flex flex-col" style={{ left: 84 + COLS * (CELL + GAP) + 40, top: 560, opacity: grid }}>
          <span className="tnum font-serif text-[96px] font-semibold leading-none text-green">{ticked}</span>
          <span className="mt-2 font-sans text-[22px] font-medium leading-tight text-ink">
            entries typed
            <br />
            and tested
          </span>
        </div>

        {/* the use code, with the clause numbers the film kept back until now */}
        <div
          className="absolute w-[706px] rounded-xl border border-rule-strong bg-surface px-8 py-6 shadow-[0_20px_44px_-34px_rgba(24,33,43,0.5)]"
          style={{ left: 810, top: 150, opacity: cardA, transform: `translateY(${(1 - cardA) * 22}px)` }}
        >
          <div className="font-mono text-[22px] font-semibold text-blue">IS 13920:2016, Amendment 2</div>
          <div className="mt-1 font-sans text-[18px] text-muted">November 2020, clause 5.3.1</div>
          <div className="tnum mt-3 font-serif text-[24px] leading-snug text-ink">
            Elongation at least {ELONG.toFixed(1)}&nbsp;%, strength ratio {LO.toFixed(2)} to {HI.toFixed(2)}
          </div>
        </div>
        <div
          className="absolute w-[706px] rounded-xl border border-rule-strong bg-surface px-8 py-6 shadow-[0_20px_44px_-34px_rgba(24,33,43,0.5)]"
          style={{ left: 810, top: 386, opacity: cardB, transform: `translateY(${(1 - cardB) * 22}px)` }}
        >
          <div className="font-mono text-[22px] font-semibold text-gold">{STATS.qcoSo}</div>
          <div className="mt-2 whitespace-nowrap font-serif text-[24px] leading-snug text-ink">{STATS.qcoName}</div>
        </div>

        {/* what is ours */}
        <div
          className="absolute flex items-center gap-3 rounded-md border border-red/50 bg-surface px-4 py-2.5"
          style={{ left: 810, top: 610, opacity: note, transform: `translateY(${(1 - note) * 10}px)` }}
        >
          <span className="font-sans text-[21px] font-medium text-red">Clause 4.2 is a sample we wrote</span>
        </div>
      </div>
    </div>
  );
}
