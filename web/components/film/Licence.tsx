"use client";
// Scene 06 in film mode. Around the clause. Two test standards that IS 1786 cites roll their year
// forward to the newer edition, then a bundle of the fixed grade arrives at the site, its tag
// swings, and a gold stamp lands on it for the licence the 2024 steel order requires.
import { ALLIED, ANALYSIS, STATS } from "@/lib/engine";
import { clamp01, easeInOut, easeOut, win } from "@/lib/clock";

/** Moments in the scene, in seconds, shared with the numbers summary. */
export const LICENCE_AT = { count: 3.0, bundle: 3.6, order: 6.0 };
const NEWER = ALLIED.filter((r) => r.newer && r.citedYear !== null);
/** Plain names for the two test methods, in film words. */
const NAME: Record<string, string> = { "IS 1608 (Part 1)": "Tensile test", "IS 1599": "Bend test" };
const shortId = (id: string) => id.replace(/ \(Part \d+\)$/, "");

/** A year that rolls digit by digit from one value to another, like an odometer. */
function Odometer({ from, to, k }: { from: number; to: number; k: number }) {
  const a = String(from).split("");
  const b = String(to).split("");
  return (
    <span className="tnum inline-flex font-serif text-[64px] font-semibold leading-none">
      {a.map((d, i) => {
        const same = d === b[i];
        const kk = same ? 0 : easeInOut(clamp01(k * 1.6 - i * 0.2));
        return (
          <span key={i} className="relative inline-block h-[64px] overflow-hidden" style={{ width: "0.62em" }}>
            <span className="absolute left-0 top-0 flex flex-col" style={{ transform: `translateY(${-64 * kk}px)` }}>
              <span className="h-[64px]" style={{ color: same ? "var(--ink)" : "var(--muted)" }}>
                {d}
              </span>
              {kk > 0 && <span className="h-[64px] text-gold">{b[i]}</span>}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** A bundle of ribbed bars, tied twice, seen from the side. */
const BUNDLE_W = 860;
const TIES = [200, 650];
function Bundle() {
  const rows = [4, 3, 4];
  const H = 30;
  return (
    <svg width={BUNDLE_W + 20} height={150} viewBox={`0 0 ${BUNDLE_W + 20} 150`} className="overflow-visible">
      {rows.map((n, ri) =>
        Array.from({ length: n }, (_, ci) => {
          const y = 18 + ri * 30 + ci * 3 - (n === 3 ? 0 : 4);
          const x = 10 + (ri % 2) * 8 + ci * 2;
          return (
            <g key={`${ri}-${ci}`} transform={`translate(${x} ${y})`}>
              <rect x={0} y={0} width={BUNDLE_W - ci * 4} height={H - 6} rx={11} fill={ri === 1 ? "#5d6b7a" : "#6b7a8a"} stroke="#3f4954" strokeWidth={1} />
              <g stroke="rgba(255,255,255,0.28)" strokeWidth={2}>
                {Array.from({ length: Math.floor((BUNDLE_W - 20) / 14) }, (_, i) => (
                  <line key={i} x1={8 + i * 14} y1={H - 9} x2={15 + i * 14} y2={3} />
                ))}
              </g>
            </g>
          );
        }),
      )}
      {TIES.map((x) => (
        <rect key={x} x={x} y={4} width={14} height={118} rx={3} fill="#2a333d" />
      ))}
    </svg>
  );
}

export function Licence({ t }: { t: number }) {
  const title = 1;
  const cards = NEWER.map((_, i) => easeOut(win(t, 0.3 + i * 0.25, 0.6)));
  const roll = NEWER.map((_, i) => win(t, 1.5 + i * 0.5, 1.0));
  const count = easeOut(win(t, LICENCE_AT.count, 0.4));
  const bundle = easeOut(win(t, LICENCE_AT.bundle, 1.3));
  const order = easeOut(win(t, LICENCE_AT.order, 0.5));
  const stamp = easeOut(win(t, 7.6, 0.3));
  const swingT = Math.max(0, t - 4.7);
  const swing = (swingT > 0 ? 14 * Math.exp(-swingT * 0.9) * Math.sin(swingT * 5.2) : 0) + (stamp > 0 && stamp < 1 ? 4 * (1 - stamp) : 0);
  const push = 1 + 0.025 * easeInOut(win(t, 0, 12));
  const [lo, hi] = ANALYSIS.sizeMm;

  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      <div className="absolute inset-0" style={{ transform: `scale(${push})`, transformOrigin: "800px 450px" }}>
        <h2 className="absolute left-[84px] top-[40px] font-serif text-[36px] font-semibold text-ink" style={{ opacity: title }}>
          Around the clause
        </h2>

        {/* the test standards IS 1786 cites, rolled forward to their newer editions */}
        <div className="absolute flex flex-col gap-6" style={{ left: 84, top: 250 }}>
          {NEWER.map((r, i) => (
            <div
              key={r.id}
              className="w-[440px] rounded-xl border border-rule-strong bg-surface px-7 py-5 shadow-[0_20px_44px_-34px_rgba(24,33,43,0.5)]"
              style={{ opacity: cards[i], transform: `translateX(${(1 - cards[i]) * -24}px)` }}
            >
              <div className="flex items-baseline justify-between">
                <span className="font-sans text-[22px] font-semibold text-ink">{NAME[r.id] ?? r.shortTitle}</span>
                <span className="font-mono text-[18px] text-muted">{shortId(r.id)}</span>
              </div>
              <div className="mt-3 flex items-end gap-4">
                <Odometer from={r.citedYear!} to={r.latestYear!} k={roll[i]} />
                <span className="mb-1.5 font-sans text-[19px] font-medium text-gold" style={{ opacity: easeOut(clamp01(roll[i] * 2 - 1)) }}>
                  newer edition
                </span>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-4 pl-1" style={{ opacity: count, transform: `translateY(${(1 - count) * 10}px)` }}>
            <span className="tnum font-serif text-[64px] font-semibold leading-none text-gold">{STATS.newerEditions}</span>
            <span className="font-sans text-[22px] font-medium text-ink">flagged for review</span>
          </div>
        </div>

        {/* the delivery: a bundle of the fixed grade, its tag, and the licence stamp */}
        <div className="absolute" style={{ left: 640 + (1 - bundle) * 1000, top: 286 }}>
          <Bundle />
          {/* the tag hangs from the right-hand tie */}
          <div className="absolute" style={{ left: TIES[1] + 7, top: 120, transformOrigin: "0 0", transform: `rotate(${swing}deg)` }}>
            <div className="ml-[-1px] h-[56px] w-[2px] bg-ink/70" />
            <div className="relative -ml-[150px] w-[300px] rounded-lg border-2 border-ink bg-gold-wash px-6 pb-5 pt-4 shadow-[0_16px_28px_-14px_rgba(24,33,43,0.6)]">
              <span className="absolute left-1/2 top-2.5 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-ink bg-paper" />
              <div className="mt-4 font-mono text-[42px] font-bold leading-none text-ink">{STATS.fixedGrade}</div>
              <div className="tnum mt-2.5 font-mono text-[21px] text-ink">
                {lo} to {hi} mm
              </div>
              {/* the stamp */}
              <div
                className="absolute -right-14 -top-10 flex h-[132px] w-[132px] items-center justify-center rounded-full border-[3.5px] border-gold bg-surface/90 text-center font-sans text-[22px] font-bold uppercase leading-tight tracking-wide text-gold"
                style={{ opacity: stamp, transform: `rotate(-12deg) scale(${1.5 - 0.5 * stamp})` }}
              >
                BIS
                <br />
                licence
              </div>
            </div>
          </div>
        </div>

        {/* the order that makes the licence mandatory */}
        <div className="absolute w-[820px]" style={{ left: 660, top: 744, opacity: order, transform: `translateY(${(1 - order) * 12}px)` }}>
          <div className="smallcaps text-[16px] text-gold">Required by the steel order of {STATS.qcoYear}</div>
          <div className="mt-1.5 font-serif text-[28px] leading-snug text-ink">{STATS.qcoName}</div>
        </div>
      </div>
    </div>
  );
}
