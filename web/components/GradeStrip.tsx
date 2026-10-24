"use client";
// The hero. The grades the clause lets a supplier ship, each with the elongation IS 1786
// guarantees, against the 14.5 % line IS 13920 sets. Bars below the line turn red, grades
// IS 13920 does not permit get hatched, and the worst case rises. The fix pass then sends
// every grade but one out of the admitted set.
import { gradeRow, rule } from "@specsieve/engine/core";
import type { Grade } from "@specsieve/engine/types";
import { BEFORE, STATS, pct, solveSample } from "@/lib/engine";
import { easeOut } from "@/lib/clock";
import type { WsState } from "@/lib/scenes";
import { cn } from "@/lib/utils";

const MAX = 20; // percent at the top of the axis
const H = 330; // px for 0 to 20 %
const TOP = 54; // room above the axis for value labels
const AXIS_W = 44;
const COL_W = 68;
const LINE = rule("elongation-min").value as number;
const ALLOWED = rule("grade-list").value as number[];

const fails = (g: Grade, id: string) => BEFORE.checks.some((c) => c.grade === g && c.ruleId === id && c.status === "fails");
const GRADES = BEFORE.admitted;
const FAILING = GRADES.filter((g) => fails(g, "elongation-min"));
const NOT_PERMITTED = GRADES.filter((g) => fails(g, "grade-list"));
const WORST = BEFORE.worstCase!;

function clauseLetters(ids: string[]) {
  return ids
    .map((id) => rule(id as Parameters<typeof rule>[0]).clause.match(/\(([a-d])\)/)?.[1])
    .filter((l): l is string => Boolean(l))
    .sort()
    .map((l) => `(${l})`)
    .join(", ");
}

export function GradeStrip({ state, film }: { state: WsState; film: boolean }) {
  const now = solveSample(state.applied);
  const fixed = state.applied.includes("fix-grade");
  const survivor = fixed ? now.admitted[0] : null;
  const yOf = (v: number) => TOP + H - (v / MAX) * H;
  const width = AXIS_W + GRADES.length * COL_W;
  const centreShift = (i: number) => (GRADES.length / 2 - 0.5 - i) * COL_W;

  return (
    <div className="flex h-full flex-col">
      <header className="mb-1 flex items-baseline justify-between">
        <h3 className="font-serif text-[22px] font-semibold text-ink">What clause 4.2 lets a supplier ship</h3>
        <span className="font-mono text-[14px] text-muted">IS 1786 Table 3, Amd 3</span>
      </header>
      <p className="helper mb-1 font-sans text-[14px] text-muted">
        Each bar is the elongation IS 1786 guarantees for a grade. The dashed line is the minimum IS 13920 sets for steel resisting earthquake forces in RC
        frames.
      </p>

      <div className="relative mx-auto mt-2 shrink-0" style={{ width, height: TOP + H + (film ? 112 : 136) }}>
        {/* axis */}
        {[0, 5, 10, 15, 20].map((v) => (
          <div key={v} className="absolute flex items-center" style={{ left: 0, right: 0, top: yOf(v) - 9 }}>
            <span className="tnum w-[34px] text-right font-mono text-[14px] text-muted/80">{v}</span>
            <span className="ml-[10px] h-px flex-1" style={{ background: v === 0 ? "var(--ink)" : "var(--rule)" }} />
          </div>
        ))}
        <span className="helper absolute -left-1 font-sans text-[14px] text-muted" style={{ top: TOP - 46 }}>
          elongation, %
        </span>
        {/* legend for the IS 13920 line, above the axis so it never meets a value */}
        <div
          className="absolute flex items-center gap-2.5 whitespace-nowrap"
          style={{ right: 0, top: TOP - 48, opacity: state.line >= 1 ? 1 : 0, transition: "opacity 200ms" }}
        >
          <span
            className="inline-block h-[2px] w-8"
            style={{ backgroundImage: "repeating-linear-gradient(to right, var(--ink) 0 7px, transparent 7px 11px)" }}
          />
          <span className="tnum font-mono text-[17px] font-medium text-ink">{pct(LINE)}</span>
          <span className="font-mono text-[15px] text-muted">IS 13920 cl 5.3.1(a), Amd 2</span>
        </div>

        {/* the IS 13920 line */}
        <div
          className="absolute"
          style={{
            left: AXIS_W,
            top: yOf(LINE) - 1,
            width: (width - AXIS_W) * state.line,
            height: 2,
            backgroundImage: "repeating-linear-gradient(to right, var(--ink) 0 9px, transparent 9px 15px)",
          }}
        />

        {/* columns */}
        {GRADES.map((g, i) => {
          const row = gradeRow(g);
          const grow = easeOut((state.barsMs - i * 80) / 500);
          const redIdx = FAILING.indexOf(g);
          const isRed = redIdx >= 0 && redIdx < state.red;
          const notPermitted = NOT_PERMITTED.includes(g);
          const leaving = fixed && g !== survivor;
          const isSurvivor = g === survivor;
          const isWorst = g === WORST.grade && state.worst > 0 && !fixed;
          const leaveOrder = GRADES.filter((x) => x !== survivor).indexOf(g);
          const barColor = isSurvivor ? "var(--green)" : isRed ? "var(--red)" : "var(--steel)";
          return (
            <div
              key={g}
              className="absolute top-0"
              style={{
                left: AXIS_W + i * COL_W,
                width: COL_W,
                height: TOP + H + (film ? 112 : 136),
                opacity: leaving ? 0 : 1,
                transform: leaving ? "translateY(46px)" : isSurvivor ? `translateX(${centreShift(i)}px)` : isWorst ? "translateY(-12px)" : "none",
                transition: leaving
                  ? `opacity 300ms var(--ease-out) ${leaveOrder * 130}ms, transform 300ms var(--ease-out) ${leaveOrder * 130}ms`
                  : isSurvivor
                    ? "transform 520ms var(--ease-out) 1000ms"
                    : "transform 320ms var(--ease-out)",
              }}
            >
              {/* hatch for grades IS 13920 does not permit */}
              <div className="hatch absolute rounded-sm" style={{ left: 6, right: 6, top: yOf(MAX), height: H, opacity: notPermitted ? state.hatch : 0 }} />
              {isWorst && (
                <div
                  className="absolute rounded-md border-2 border-red bg-surface shadow-[0_14px_26px_-14px_rgba(194,65,12,0.55)]"
                  style={{
                    left: 1,
                    right: 1,
                    top: yOf(row.elongationMin) - 36,
                    height: TOP + H + (film ? 62 : 82) - (yOf(row.elongationMin) - 36),
                    opacity: state.worst,
                  }}
                />
              )}
              {/* value */}
              <div
                className={cn(
                  "tnum absolute w-full text-center font-mono text-[16px] font-medium",
                  isRed ? "text-red" : isSurvivor ? "text-green" : "text-ink",
                )}
                style={{ top: yOf(row.elongationMin * grow) - 26, opacity: grow > 0.6 ? 1 : 0 }}
              >
                {row.elongationMin.toFixed(1)}
              </div>
              {/* bar */}
              <div
                className="absolute rounded-t-[3px]"
                style={{
                  left: (COL_W - 34) / 2,
                  width: 34,
                  top: yOf(row.elongationMin * grow),
                  height: (row.elongationMin / MAX) * H * grow,
                  background: barColor,
                  transition: "background-color 220ms var(--ease-out)",
                }}
              />
              {/* grade */}
              <div
                className={cn("absolute w-full text-center leading-none", isSurvivor ? "text-green" : "text-ink")}
                style={{ top: TOP + H + 9, opacity: grow > 0 ? 1 : 0 }}
              >
                <div className="font-sans text-[15px] text-muted">Fe</div>
                <div className="tnum mt-1 font-mono text-[18px] font-medium">{g.replace("Fe ", "")}</div>
              </div>
              <div
                className="helper tnum absolute w-full text-center font-mono text-[14px] text-muted"
                style={{ top: TOP + H + 58, opacity: grow > 0 ? 1 : 0 }}
              >
                ≥{row.tsYsMin.toFixed(2)}
              </div>
            </div>
          );
        })}

        {/* bracket under the grades IS 13920 does not permit */}
        {NOT_PERMITTED.length > 0 && (
          <div
            className="absolute"
            style={{
              left: AXIS_W + GRADES.indexOf(NOT_PERMITTED[0]) * COL_W + 6,
              width: NOT_PERMITTED.length * COL_W - 12,
              top: TOP + H + (film ? 60 : 80),
              opacity: fixed ? 0 : state.hatch,
              transition: "opacity 250ms",
            }}
          >
            <div className="h-2 border-x-2 border-b-2 border-red/70" />
            <div className="-mx-10 mt-1 whitespace-nowrap text-center font-sans text-[15px] font-medium text-red">grades IS 13920 does not permit</div>
          </div>
        )}
      </div>

      {/* the worst case, or after the fix, the one grade left */}
      <div className="relative mt-1 min-h-[150px] shrink-0">
        {!fixed && (
          <div
            className="ml-auto w-[400px] rounded-lg border border-red/40 bg-surface px-5 py-4 shadow-[0_16px_34px_-24px_rgba(194,65,12,0.6)]"
            style={{ opacity: state.worst > 0 ? 1 : 0, transform: `translateY(${(1 - easeOut(state.worst)) * 18}px)`, transition: "opacity 200ms" }}
          >
            <p className="font-serif text-[21px] font-semibold leading-snug text-ink" style={{ opacity: state.worst > 0 ? 1 : 0 }}>
              A supplier can ship {WORST.grade}.
            </p>
            <p className="tnum mt-1 font-mono text-[17px] text-ink" style={{ opacity: state.worst >= 0.3 ? 1 : 0 }}>
              Elongation {pct(WORST.elongation)}.
            </p>
            <p className="mt-1.5 font-sans text-[17px] font-medium text-green" style={{ opacity: state.worst >= 0.55 ? 1 : 0 }}>
              ✓ Passes clause 4.2.
            </p>
            <p className="mt-0.5 font-sans text-[17px] font-medium text-red" style={{ opacity: state.worst >= 0.8 ? 1 : 0 }}>
              ✗ Fails IS 13920 cl 5.3.1{clauseLetters(WORST.failed)}.
            </p>
          </div>
        )}
        {fixed && survivor && (
          <div
            className="mx-auto w-fit rounded-lg border border-green/40 bg-green-wash/70 px-5 py-3 text-center"
            style={{ animation: "rise-in 360ms var(--ease-out) 1500ms both" }}
          >
            <p className="font-serif text-[21px] font-semibold text-green">
              {survivor}, elongation {pct(gradeRow(survivor).elongationMin)}
            </p>
            <p className="font-sans text-[16px] text-ink">
              The only grade left. It meets {pct(LINE)}, and IS 13920 permits {ALLOWED.join(", ")}.
            </p>
          </div>
        )}
      </div>
      <p className="helper mt-auto font-sans text-[14px] text-muted">
        Worst case is the admitted grade that fails the most checks, ties broken by the higher grade. {STATS.lowestTsYsAdmitted.toFixed(2)} is the lowest TS/YS
        ratio admitted.
      </p>
    </div>
  );
}
