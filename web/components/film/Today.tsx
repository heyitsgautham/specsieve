"use client";
// Scene 02 in film mode. How it is done today. Clause 4.2 lifts off an earlier tender and lands
// on the new school block's tender, a stamp says it was copied, and a red pencil marks the open
// grade and the old edition. Other clauses are grey rules, not words, so the clause is the read.
import { ANALYSIS, SAMPLE, STATS } from "@/lib/engine";
import { clamp01, easeInOut, easeOut, win } from "@/lib/clock";

const TEXT = SAMPLE.clauseText;
const G = ANALYSIS.spans.find((s) => s.field === "grade")!;
const C = ANALYSIS.spans.find((s) => s.field === "cited")!;

/** Grey rules standing in for the other clauses on a page. */
function Rules({ widths, tone = "bg-rule-strong/70" }: { widths: number[]; tone?: string }) {
  return (
    <div className="flex flex-col gap-[13px]">
      {widths.map((w, i) => (
        <div key={i} className={`h-[9px] rounded-full ${tone}`} style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

/** A red pencil stroke under a phrase, drawn left to right. */
function Underline({ k }: { k: number }) {
  return (
    <span
      className="pointer-events-none absolute -bottom-[5px] left-[-2px] block h-[3px] rounded-full bg-red"
      style={{ width: `calc(${k * 100}% + ${4 * k}px)`, transform: "rotate(-0.6deg)", transformOrigin: "left" }}
    />
  );
}

/** A red pencil loop round a word, drawn as one stroke. */
function Circle({ k }: { k: number }) {
  return (
    <svg
      className="pointer-events-none absolute left-[-11px] top-[-9px] h-[calc(100%+18px)] w-[calc(100%+22px)] overflow-visible"
      viewBox="0 0 100 60"
      preserveAspectRatio="none"
    >
      <path
        d="M 58 4 C 88 2, 101 16, 98 32 C 95 52, 60 59, 36 56 C 10 53, -2 40, 3 24 C 8 8, 34 2, 64 6"
        fill="none"
        stroke="var(--red)"
        strokeWidth={3.2}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - k}
      />
    </svg>
  );
}

export function Today({ t }: { t: number }) {
  const sheets = easeOut(win(t, 0, 0.8));
  const glow = easeInOut(win(t, 0.9, 0.7));
  const fly = easeInOut(win(t, 1.9, 1.6));
  const lift = Math.sin(Math.PI * clamp01((t - 1.9) / 1.6));
  const stamp = easeOut(win(t, 3.8, 0.3));
  const push = easeInOut(win(t, 4.4, 1.8));
  const under = easeInOut(win(t, 6.0, 0.8));
  const noteA = easeOut(win(t, 6.7, 0.4));
  const circle = easeInOut(win(t, 8.4, 0.9));
  const noteB = easeOut(win(t, 9.2, 0.4));
  const drift = easeInOut(win(t, 6.2, 6.8));

  // The clause block, at its size on the new sheet, scaled down while it sits on the old one.
  const from = { x: 126, y: 440, s: 0.56, r: -2.4 };
  const to = { x: 806, y: 352, s: 1, r: 0 };
  const arc = -120 * lift;
  const cx = from.x + (to.x - from.x) * fly;
  const cy = from.y + (to.y - from.y) * fly + arc;
  const cs = from.s + (to.s - from.s) * fly + 0.05 * lift;
  const cr = from.r + (to.r - from.r) * fly;

  const view = 1 + 0.1 * push + 0.03 * drift;
  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      <div className="absolute inset-0" style={{ transform: `scale(${view})`, transformOrigin: "1140px 430px" }}>
        {/* an earlier tender, older paper, slightly askew */}
        <div
          className="absolute rounded-sm border border-rule-strong px-10 pb-12 pt-9 shadow-[0_24px_50px_-36px_rgba(24,33,43,0.55)]"
          style={{
            left: 90,
            top: 150,
            width: 560,
            height: 640,
            background: "#f3ecda",
            transform: `rotate(-2.4deg) translateY(${(1 - sheets) * 40}px)`,
            opacity: sheets * (1 - 0.55 * push),
          }}
        >
          <div className="smallcaps text-[16px] text-ink/60">Earlier tender</div>
          <div className="mt-4 h-[14px] w-[62%] rounded-full bg-ink/25" />
          <div className="mt-7">
            <Rules widths={[94, 88, 70]} tone="bg-ink/12" />
          </div>
          {/* where clause 4.2 sat before it was lifted */}
          <div
            className="mt-7 h-[112px] rounded"
            style={{ background: `rgba(161,98,7,${0.16 * glow})`, outline: fly > 0 ? "1.5px dashed rgba(24,33,43,0.25)" : "none" }}
          />
          <div className="mt-7">
            <Rules widths={[90, 96, 64, 0, 92, 84, 58]} tone="bg-ink/12" />
          </div>
        </div>

        {/* the new tender */}
        <div
          className="absolute rounded-sm border border-rule bg-surface px-14 pb-12 pt-10 shadow-[0_30px_60px_-40px_rgba(24,33,43,0.5)]"
          style={{ left: 760, top: 96, width: 760, height: 720, transform: `translateY(${(1 - sheets) * 30}px)`, opacity: sheets }}
        >
          <div className="flex items-start justify-between gap-6">
            <div>
              <div className="smallcaps text-[16px]">New school block, section 4</div>
              <div className="mt-4 h-[16px] w-[360px] rounded-full bg-ink/20" />
            </div>
            <div className="shrink-0 rounded border border-red/60 px-2.5 py-1 font-mono text-[16px] text-red">Sample written for this demo</div>
          </div>
          <div className="mt-8">
            <Rules widths={[96, 90, 72]} />
          </div>
          {/* the slot the copied clause lands in */}
          <div className="mt-7 h-[170px] rounded border-[1.5px] border-dashed border-ink/20" style={{ opacity: 1 - fly }} />
          <div className="mt-[176px]">
            <Rules widths={[92, 86, 60, 0, 94]} />
          </div>
          <div className="absolute bottom-8 left-14 font-sans text-[16px] text-muted">Illustrative format</div>
        </div>

        {/* clause 4.2, moving from the old sheet to the new one */}
        <div
          className="absolute w-[700px] rounded px-4 py-3"
          style={{
            left: cx,
            top: cy,
            transform: `rotate(${cr}deg) scale(${cs})`,
            transformOrigin: "0 0",
            background: `rgba(161,98,7,${0.1 + 0.06 * glow * (1 - fly)})`,
            boxShadow: lift > 0.02 ? `0 ${26 * lift}px ${40 * lift}px -20px rgba(24,33,43,${0.45 * lift})` : "none",
            opacity: sheets,
          }}
        >
          <p className="font-serif text-[28px] leading-[1.55] text-ink">
            {TEXT.slice(0, G.start)}
            <span className="relative whitespace-nowrap">
              {TEXT.slice(G.start, G.end)}
              {under > 0 && <Underline k={under} />}
            </span>
            {TEXT.slice(G.end, C.start)}
            <span className="relative">
              {TEXT.slice(C.start, C.end)}
              {circle > 0 && <Circle k={circle} />}
            </span>
            {TEXT.slice(C.end)}
          </p>
          {/* copied, stamped once it lands */}
          <div
            className="absolute right-2 -top-[60px] rounded-[4px] border-[2.5px] border-red px-3 py-1.5 font-mono text-[18px] font-bold uppercase tracking-wide text-red"
            style={{ opacity: stamp, transform: `rotate(-6deg) scale(${1.4 - 0.4 * stamp})`, background: "rgba(255,255,255,0.8)" }}
          >
            Copied from an earlier tender
          </div>
        </div>

        {/* red pencil notes in the margin */}
        <div
          className="absolute font-serif text-[30px] italic text-red"
          style={{ left: 836, top: 572, opacity: noteA, transform: `translateY(${(1 - noteA) * 8}px)` }}
        >
          or higher, how high?
        </div>
        <div
          className="absolute flex items-baseline gap-3 text-red"
          style={{ left: 1200, top: 556, opacity: noteB, transform: `translateY(${(1 - noteB) * 8}px)` }}
        >
          <span className="tnum font-serif text-[64px] font-semibold leading-none">{STATS.citedEdition}</span>
          <span className="font-serif text-[26px] italic leading-tight">edition</span>
        </div>
      </div>

      <div className="absolute left-14 top-11 font-serif text-[30px] font-semibold text-ink">Today</div>
    </div>
  );
}
