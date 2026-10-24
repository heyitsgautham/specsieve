"use client";
// Scene 04 in film mode, the supplier's view. All of IS 1786's grades drop onto a sieve cut to
// the clause's words, and the ones the clause admits fall through. Those bars are then pulled
// together, each stops at the stretch its grade promises, the ones short of the IS 13920 line
// turn red, and the worst case lifts out with its card.
import { GRADES } from "@specsieve/engine/types";
import { ANALYSIS, BEFORE, STATS, counts, pct } from "@/lib/engine";
import { clamp01, easeInOut, easeOut, win } from "@/lib/clock";
import {
  ADMITTED,
  Bars,
  CHIP_H,
  Count,
  GradeChip,
  LABEL_X,
  LINE_X,
  Mark,
  PULL_RATE,
  PX_PER_PCT,
  ROW_Y,
  SHORT,
  WORST,
  ZERO_X,
  promised,
  type BarState,
} from "./bars";

const C = counts(BEFORE);
const TOKEN_X = (i: number) => 84 + i * 132;
const TOKEN_Y = 318;
const MESH_Y = 444;
const MESH_H = 38;
const HELD_Y = MESH_Y + MESH_H + 26;

/** When the pull starts, and when a grade's bar stops. */
export const HERO = { pull: 9.8, stop: (g: (typeof ADMITTED)[number]) => 9.8 + promised(g) / PULL_RATE, short: 13.3, worst: 15.2 };

/** Where a grade's chip is at time t, from its place in the row above the sieve to its bar's row. */
function token(i: number, t: number) {
  const g = GRADES[i];
  const r = ADMITTED.indexOf(g);
  const appear = easeOut(win(t, 0.25 + i * 0.06, 0.4));
  const fallAt = 2.6 + i * 0.12;
  const k = clamp01((t - fallAt) / 0.55);
  if (r < 0) {
    // stopped by the mesh, with a small bounce
    const land = MESH_Y - CHIP_H - 2;
    const fall = k * k;
    const bounce = k >= 1 ? Math.max(0, Math.sin(clamp01((t - fallAt - 0.55) / 0.3) * Math.PI)) * 9 : 0;
    return { g, x: TOKEN_X(i), y: TOKEN_Y + (land - TOKEN_Y) * fall - bounce, o: appear * (1 - easeOut(win(t, 5.6, 0.7))), rejected: k >= 1 };
  }
  const fall = k * k;
  const glide = easeInOut(win(t, 6.0 + r * 0.05, 1.0));
  const y = TOKEN_Y + (HELD_Y - TOKEN_Y) * fall;
  return { g, x: TOKEN_X(i) + (LABEL_X - TOKEN_X(i)) * glide, y: y + (ROW_Y(r) - CHIP_H / 2 - y) * glide, o: appear, rejected: false };
}

export function Hero({ t }: { t: number }) {
  const title = 1;
  const mesh = easeOut(win(t, 0.8, 0.5)) * (1 - easeOut(win(t, 5.6, 0.7)));
  const tag = easeOut(win(t, 1.3, 0.4)) * (1 - easeOut(win(t, 5.6, 0.7)));
  const through = easeOut(win(t, 4.6, 0.4));
  const line = easeInOut(win(t, 8.4, 0.8));
  const lineLabel = easeOut(win(t, 9.0, 0.4));
  const zero = easeOut(win(t, 7.4, 0.5));
  const shortIn = easeOut(win(t, HERO.short, 0.4));
  const lift = easeOut(win(t, HERO.worst, 0.5));
  const card = easeOut(win(t, HERO.worst + 0.2, 0.6));
  const push = 1 + 0.022 * easeInOut(win(t, 7, 15));
  const pulled = Math.max(0, (t - HERO.pull) * PULL_RATE);

  const bars: BarState[] = ADMITTED.map((g, r) => {
    const stopped = pulled >= promised(g);
    const isShort = SHORT.includes(g);
    return {
      g,
      y: ROW_Y(r) - (g === WORST.grade ? 6 * lift : 0),
      stretch: Math.min(pulled, promised(g)),
      rod: easeOut(win(t, 7.0 + r * 0.06, 0.6)),
      tone: isShort && stopped ? "red" : "steel",
      opacity: 1,
    };
  });

  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      <div className="absolute inset-0" style={{ transform: `scale(${push})`, transformOrigin: "800px 470px" }}>
        <h2 className="absolute left-[84px] top-[40px] font-serif text-[36px] font-semibold text-ink" style={{ opacity: title }}>
          What a supplier can ship
        </h2>
        <div
          className="absolute smallcaps text-[16px]"
          style={{ left: 84, top: TOKEN_Y - 34, opacity: easeOut(win(t, 0.3, 0.4)) * (1 - easeOut(win(t, 5.6, 0.6))) }}
        >
          IS 1786, all {STATS.gradesInStandard} grades
        </div>

        {/* the sieve, cut to the clause's own words */}
        <div
          className="absolute rounded-sm border-2 border-ink"
          style={{
            left: 70,
            top: MESH_Y,
            width: 1460,
            height: MESH_H,
            opacity: mesh,
            background:
              "repeating-linear-gradient(90deg, transparent 0 13px, rgba(24,33,43,0.6) 13px 15px), repeating-linear-gradient(0deg, transparent 0 10px, rgba(24,33,43,0.5) 10px 12px), var(--paper-deep)",
          }}
        />
        <div className="absolute flex items-center gap-3" style={{ left: 84, top: MESH_Y + MESH_H + 16, opacity: tag }}>
          <span className="font-serif text-[30px] italic text-red">{ANALYSIS.gradePhrase.text}</span>
        </div>

        {/* the grades, as chips that fall and then label their bars */}
        {GRADES.map((_, i) => {
          const tk = token(i, t);
          return (
            <GradeChip
              key={tk.g}
              g={tk.g}
              tone={tk.rejected ? "muted" : bars.find((b) => b.g === tk.g)?.tone === "red" ? "red" : "ink"}
              style={{ left: tk.x, top: tk.y, opacity: tk.o }}
            />
          );
        })}

        <Bars bars={bars} line={line} zero={zero} />

        {/* the start of the pull, and the line IS 13920 sets */}
        <div
          className="absolute -translate-x-1/2 whitespace-nowrap font-sans text-[17px] text-muted"
          style={{ left: ZERO_X, top: ROW_Y(0) - 90, opacity: zero }}
        >
          before the pull
        </div>
        <div className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: LINE_X, top: ROW_Y(0) - 124, opacity: lineLabel }}>
          <span className="tnum font-serif text-[32px] font-semibold text-ink">{pct(STATS.elongationMin)}</span>
          <span className="ml-2 font-sans text-[20px] text-ink">needed</span>
        </div>

        {/* what each short bar promises, where it stopped */}
        {bars
          .filter((b) => b.tone === "red")
          .map((b) => (
            <div
              key={b.g}
              className="tnum absolute w-[80px] -translate-x-1/2 text-center font-mono text-[19px] font-semibold text-red"
              style={{
                left: ZERO_X + PX_PER_PCT * b.stretch + 13,
                top: b.y - 41,
                opacity: easeOut(win(t, HERO.stop(b.g), 0.3)) * (b.g === WORST.grade ? 1 - lift : 1),
              }}
            >
              {promised(b.g).toFixed(1)}
            </div>
          ))}

        {/* the worst case, raised out of the set */}
        <div
          className="absolute rounded-lg border-2 border-red"
          style={{
            left: LABEL_X - 10,
            top: ROW_Y(ADMITTED.indexOf(WORST.grade)) - 6 * lift - 32,
            width: ZERO_X + PX_PER_PCT * WORST.elongation + 70 - LABEL_X,
            height: 64,
            opacity: lift,
          }}
        />

        {/* the counts, from the solver */}
        <div className="absolute flex flex-col gap-7" style={{ left: 1226, top: 640 - 310 * easeInOut(win(t, 6.0, 1.0)) }}>
          <Count value={C.admitted} label="get through" tone="ink" k={through} />
          <Count value={C.below} label="fall short" tone="red" k={shortIn} />
        </div>

        <div
          className="absolute w-[300px] rounded-xl border border-red/40 bg-surface px-6 py-5 shadow-[0_22px_44px_-26px_rgba(194,65,12,0.55)]"
          style={{ left: 1226, top: 600, opacity: card, transform: `translateY(${(1 - card) * 18}px)` }}
        >
          <p className="font-serif text-[24px] font-semibold leading-snug text-ink">A supplier can ship {WORST.grade}.</p>
          <p className="tnum mt-1 font-mono text-[20px] text-red">Stretch {pct(WORST.elongation)}</p>
          <p className="mt-3 flex items-center gap-2 font-sans text-[19px] font-medium text-green">
            <Mark ok /> Passes clause 4.2
          </p>
          <p className="mt-1 flex items-center gap-2 font-sans text-[19px] font-medium text-red">
            <Mark ok={false} /> Fails IS 13920
          </p>
        </div>
      </div>
    </div>
  );
}
