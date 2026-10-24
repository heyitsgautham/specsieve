"use client";
// The shared picture for scenes 04 and 05. Each admitted grade is a steel bar held in two jaws.
// The bars are pulled together at the same speed, and each one stops at the elongation IS 1786
// guarantees for its grade, so the bars that cannot reach the IS 13920 line stop short of it.
// Lengths come from Table 3 through the engine, and the line from the IS 13920 rule.
import { gradeRow, rule } from "@specsieve/engine/core";
import type { Grade } from "@specsieve/engine/types";
import { BEFORE } from "@/lib/engine";
import { clamp01 } from "@/lib/clock";

export const ADMITTED = BEFORE.admitted;
export const ELONGATION_MIN = rule("elongation-min").value as number;
const fails = (g: Grade, id: string) => BEFORE.checks.some((c) => c.grade === g && c.ruleId === id && c.status === "fails");
export const SHORT = ADMITTED.filter((g) => fails(g, "elongation-min"));
export const WORST = BEFORE.worstCase!;
export const promised = (g: Grade) => gradeRow(g).elongationMin;

// Layout on the 1600 x 900 stage.
export const ROW_Y = (i: number) => 214 + i * 70;
export const LABEL_X = 84;
export const CHIP_W = 118;
export const CHIP_H = 48;
const JAW_W = 26;
const ROD_X0 = LABEL_X + CHIP_W + 30 + JAW_W;
export const ZERO_X = 640; // where every bar ends before the pull
export const PX_PER_PCT = 27;
export const xAt = (pct: number) => ZERO_X + PX_PER_PCT * pct;
export const LINE_X = xAt(ELONGATION_MIN);
/** Seconds the pull takes to reach a given elongation, at the shared pulling speed. */
export const PULL_RATE = 4.2; // percent a second

/** A grade as a chip, "Fe" small above the number. Used as the falling token and the row label. */
export function GradeChip({ g, tone = "ink", style }: { g: Grade; tone?: "ink" | "red" | "green" | "muted"; style?: React.CSSProperties }) {
  const color = tone === "red" ? "var(--red)" : tone === "green" ? "var(--green)" : tone === "muted" ? "var(--muted)" : "var(--ink)";
  const border = tone === "red" ? "rgba(194,65,12,0.55)" : tone === "green" ? "rgba(21,128,61,0.6)" : "rgba(24,33,43,0.22)";
  return (
    <div
      className="absolute flex items-baseline justify-center gap-1.5 rounded-md border bg-surface"
      style={{ width: CHIP_W, height: CHIP_H, paddingTop: 9, borderColor: border, color, ...style }}
    >
      <span className="font-sans text-[17px]">Fe</span>
      <span className="tnum font-mono text-[25px] font-semibold leading-none">{g.replace("Fe ", "")}</span>
    </div>
  );
}

export interface BarState {
  g: Grade;
  y: number; // centre line of the row
  stretch: number; // percent pulled so far, already capped at what the grade promises
  rod: number; // 0..1, the bar growing in from the jaw
  tone: "steel" | "red" | "green";
  opacity: number;
  lift?: number; // 0..1, the row raised out of the set
}

function Rod({ s }: { s: BarState }) {
  const end = ZERO_X + PX_PER_PCT * s.stretch;
  const len = (end - ROD_X0) * s.rod;
  const fill = s.tone === "red" ? "#c2410c" : s.tone === "green" ? "#15803d" : "#6b7a8a";
  const neck = clamp01((s.stretch - 6) / 10); // the waist that forms as a bar yields
  const h = 18;
  const mid = ROD_X0 + len * 0.72;
  const nh = h * (1 - 0.32 * neck);
  const top = `M ${ROD_X0} ${-h / 2} L ${mid - 70} ${-h / 2} C ${mid - 30} ${-h / 2} ${mid - 20} ${-nh / 2} ${mid} ${-nh / 2} C ${mid + 20} ${-nh / 2} ${mid + 30} ${-h / 2} ${mid + 70} ${-h / 2} L ${ROD_X0 + len} ${-h / 2}`;
  const bottom = `L ${ROD_X0 + len} ${h / 2} L ${mid + 70} ${h / 2} C ${mid + 30} ${h / 2} ${mid + 20} ${nh / 2} ${mid} ${nh / 2} C ${mid - 20} ${nh / 2} ${mid - 30} ${h / 2} ${mid - 70} ${h / 2} L ${ROD_X0} ${h / 2} Z`;
  const ribs = Math.max(0, Math.floor(len / 13));
  const id = `rod-${s.g.replace(/\W/g, "")}`;
  return (
    <g transform={`translate(0 ${s.y})`} opacity={s.opacity}>
      <defs>
        <clipPath id={id}>
          <path d={top + bottom} />
        </clipPath>
      </defs>
      {/* left jaw, fixed */}
      <rect x={ROD_X0 - JAW_W} y={-17} width={JAW_W} height={34} rx={3} fill="#2a333d" opacity={s.rod > 0 ? 1 : 0} />
      {len > 2 && (
        <>
          <path d={top + bottom} fill={fill} />
          <g clipPath={`url(#${id})`} stroke="rgba(255,255,255,0.32)" strokeWidth={2}>
            {Array.from({ length: ribs }, (_, i) => {
              const x = ROD_X0 + 6 + i * (len / Math.max(1, ribs));
              return <line key={i} x1={x - 5} y1={h / 2} x2={x + 5} y2={-h / 2} />;
            })}
          </g>
          {/* right jaw, pulling */}
          <rect x={ROD_X0 + len} y={-17} width={JAW_W} height={34} rx={3} fill="#2a333d" />
        </>
      )}
    </g>
  );
}

/** Every bar, the start line and the IS 13920 line, drawn in one SVG over the stage. */
export function Bars({ bars, line, zero }: { bars: BarState[]; line: number; zero: number }) {
  const y0 = ROW_Y(0) - 50;
  const y1 = ROW_Y(ADMITTED.length - 1) + 46;
  return (
    <svg viewBox="0 0 1600 900" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      <line x1={ZERO_X} y1={y0} x2={ZERO_X} y2={y1} stroke="var(--steel)" strokeWidth={1.4} strokeDasharray="2 6" opacity={zero} />
      {bars.map((b) => (
        <Rod key={b.g} s={b} />
      ))}
      {line > 0 && (
        <line x1={LINE_X} y1={y0 - 16} x2={LINE_X} y2={y0 - 16 + (y1 - y0 + 16) * line} stroke="var(--ink)" strokeWidth={2.4} strokeDasharray="10 7" />
      )}
    </svg>
  );
}

/** A tick or a cross drawn as a path, so it reads as a mark and not as a word. */
export function Mark({ ok, size = 22 }: { ok: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0">
      {ok ? (
        <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="var(--green)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="var(--red)" strokeWidth={3} strokeLinecap="round" />
      )}
    </svg>
  );
}

/** A big rolling number with its label, for the right-hand column. */
export function Count({ value, label, tone, k, from }: { value: number; label: string; tone: "ink" | "red" | "green"; k: number; from?: number }) {
  const color = tone === "red" ? "var(--red)" : tone === "green" ? "var(--green)" : "var(--ink)";
  return (
    <div className="flex items-center gap-5" style={{ opacity: k, transform: `translateY(${(1 - k) * 12}px)` }}>
      <span className="tnum w-[92px] text-right font-serif text-[86px] font-semibold leading-none" style={{ color }}>
        {value}
      </span>
      <span className="flex flex-col">
        <span className="font-sans text-[22px] font-medium leading-tight text-ink">{label}</span>
        {from !== undefined && <span className="tnum mt-1 font-mono text-[18px] text-muted">from {from}</span>}
      </span>
    </div>
  );
}
