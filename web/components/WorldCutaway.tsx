"use client";
// Scene 01. A three-storey RC school block draws itself, the camera pushes into a beam-column
// joint, the frame shakes once, and one bar necks under the word "elongation". Its bundle tag
// then links to the tender line that buys the steel. Every frame is a function of t.
import { SAMPLE, STATS } from "@/lib/engine";
import { clamp01, easeInOut, easeOut, win } from "@/lib/clock";

const GROUND = 700;
const LEVELS = [560, 420, 280]; // floor 1, floor 2, roof
const COLS = Array.from({ length: 6 }, (_, i) => 360 + i * 176);
const COL_W = 22;
const BEAM_D = 26;
const SLAB = 14;
const JOINT = { x: COLS[1], y: LEVELS[0] + BEAM_D / 2 };

const romanWords: Record<string, string> = { II: "II", III: "III", IV: "IV", V: "V" };

function Draw({ p, children }: { p: number; children: React.ReactNode }) {
  // Children use pathLength=1, so a dash offset of 1 - p draws them in. Once drawn, the dash
  // goes away, so the lines stay solid when the camera zooms with non-scaling strokes.
  if (p >= 1) return <g>{children}</g>;
  return (
    <g strokeDasharray="1 1" strokeDashoffset={1 - clamp01(p)} style={{ opacity: p > 0 ? 1 : 0 }}>
      {children}
    </g>
  );
}

function Building({ t }: { t: number }) {
  const fill = (start: number) => easeOut(win(t, start, 0.6));
  return (
    <g
      stroke="var(--steel)"
      strokeWidth={1.6}
      fill="none"
      strokeLinejoin="round"
      style={{ vectorEffect: "non-scaling-stroke" }}
      className="[&_*]:[vector-effect:non-scaling-stroke]"
    >
      {/* ground and earth hatch */}
      <Draw p={win(t, 0, 0.7)}>
        <line pathLength={1} x1={140} y1={GROUND} x2={1460} y2={GROUND} stroke="var(--ink)" strokeWidth={2} />
      </Draw>
      <g opacity={fill(0.4) * 0.55}>
        {Array.from({ length: 66 }, (_, i) => (
          <line key={i} x1={150 + i * 20} y1={GROUND + 6} x2={136 + i * 20} y2={GROUND + 20} stroke="var(--steel-soft)" strokeWidth={1.2} />
        ))}
      </g>
      {/* footings */}
      <Draw p={win(t, 0.3, 0.7)}>
        {COLS.map((x) => (
          <g key={x}>
            <rect pathLength={1} x={x - COL_W / 2} y={GROUND} width={COL_W} height={62} />
            <rect pathLength={1} x={x - 46} y={GROUND + 62} width={92} height={22} />
          </g>
        ))}
      </Draw>
      {/* columns */}
      {COLS.map((x, i) => (
        <Draw key={x} p={win(t, 0.6 + i * 0.09, 0.8)}>
          <rect pathLength={1} x={x - COL_W / 2} y={LEVELS[2] - SLAB} width={COL_W} height={GROUND - LEVELS[2] + SLAB} fill="#EFEBE2" fillOpacity={fill(1.2)} />
        </Draw>
      ))}
      {/* slabs and beams */}
      {LEVELS.map((y, i) => (
        <Draw key={y} p={win(t, 1.2 + i * 0.22, 0.8)}>
          <rect pathLength={1} x={COLS[0] - 22} y={y - SLAB} width={COLS[5] - COLS[0] + 44} height={SLAB} fill="#EFEBE2" fillOpacity={fill(1.8 + i * 0.2)} />
          {COLS.slice(0, 5).map((x) => (
            <rect key={x} pathLength={1} x={x + COL_W / 2} y={y} width={176 - COL_W} height={BEAM_D} fill="#EFEBE2" fillOpacity={fill(1.8 + i * 0.2)} />
          ))}
        </Draw>
      ))}
      {/* parapet */}
      <Draw p={win(t, 2.0, 0.5)}>
        <polyline
          pathLength={1}
          points={`${COLS[0] - 22},${LEVELS[2] - SLAB} ${COLS[0] - 22},${LEVELS[2] - SLAB - 34} ${COLS[5] + 22},${LEVELS[2] - SLAB - 34} ${COLS[5] + 22},${LEVELS[2] - SLAB}`}
        />
      </Draw>
      {/* infill windows, a door in the middle bay */}
      {[GROUND, LEVELS[0], LEVELS[1]].map((bottom, s) =>
        COLS.slice(0, 5).map((x, b) => {
          const top = (s === 0 ? LEVELS[0] : LEVELS[s]) + BEAM_D;
          const door = s === 0 && b === 2;
          const p = win(t, 2.1 + (s * 5 + b) * 0.05, 0.5);
          return (
            <Draw key={`${s}-${b}`} p={p}>
              {door ? (
                <rect pathLength={1} x={x + 64} y={bottom - 96} width={48} height={96} strokeWidth={1.2} />
              ) : (
                <>
                  <rect pathLength={1} x={x + 34} y={top + 26} width={108} height={bottom - top - 62} strokeWidth={1.2} />
                  <line pathLength={1} x1={x + 88} y1={top + 26} x2={x + 88} y2={bottom - 36} strokeWidth={1} />
                </>
              )}
            </Draw>
          );
        }),
      )}
    </g>
  );
}

/** The bars inside the joint, shown once the camera is close enough to read them. */
function JointCage({ show, red }: { show: number; red: number }) {
  const left = JOINT.x - COL_W / 2;
  const top = LEVELS[0];
  return (
    <g opacity={show}>
      {/* column ties, closer in and near the joint as ductile detailing asks */}
      {Array.from({ length: 34 }, (_, i) => {
        const y = 452 + i * 7;
        if (y > top - SLAB && y < top + BEAM_D) return null;
        return <line key={i} x1={left + 2.5} y1={y} x2={left + COL_W - 2.5} y2={y} stroke="var(--steel)" strokeWidth={0.55} />;
      })}
      {/* beam stirrups */}
      {Array.from({ length: 44 }, (_, i) => {
        const x = 360 + i * 8;
        if (x > left - 2 && x < left + COL_W + 2) return null;
        return <line key={i} x1={x} y1={top + 2.5} x2={x} y2={top + BEAM_D - 2.5} stroke="var(--steel)" strokeWidth={0.5} />;
      })}
      {/* beam bars */}
      {[top + 4, top + BEAM_D - 4].map((y) => (
        <line key={y} x1={350} y1={y} x2={730} y2={y} stroke="var(--ink)" strokeWidth={1.5} strokeLinecap="round" />
      ))}
      {/* column bars, the right one is the bar we follow */}
      <line x1={left + 4} y1={440} x2={left + 4} y2={700} stroke="var(--ink)" strokeWidth={1.7} strokeLinecap="round" />
      <line x1={left + COL_W - 4} y1={440} x2={left + COL_W - 4} y2={700} stroke="var(--ink)" strokeWidth={1.7} strokeLinecap="round" />
      <line
        x1={left + COL_W - 4}
        y1={top + BEAM_D + 4}
        x2={left + COL_W - 4}
        y2={680}
        stroke="var(--red)"
        strokeWidth={2.4}
        strokeLinecap="round"
        opacity={red}
      />
    </g>
  );
}

/** The specimen: a bar pulled until it necks, with the elongation dimensioned above it. */
function Specimen({ k, label }: { k: number; label: number }) {
  const cx = 260;
  const cy = 120;
  const L = 330 + 46 * k;
  const h = 26;
  const n = h - 13 * k; // the neck narrows as the bar yields
  const x0 = cx - L / 2;
  const x1 = cx + L / 2;
  const nk = 60 + 20 * k; // half length of the necking taper
  const top = `M ${x0} ${cy - h / 2} L ${cx - nk} ${cy - h / 2} C ${cx - nk / 2} ${cy - h / 2} ${cx - nk / 3} ${cy - n / 2} ${cx} ${cy - n / 2} C ${cx + nk / 3} ${cy - n / 2} ${cx + nk / 2} ${cy - h / 2} ${cx + nk} ${cy - h / 2} L ${x1} ${cy - h / 2}`;
  const bottom = `L ${x1} ${cy + h / 2} L ${cx + nk} ${cy + h / 2} C ${cx + nk / 2} ${cy + h / 2} ${cx + nk / 3} ${cy + n / 2} ${cx} ${cy + n / 2} C ${cx - nk / 3} ${cy + n / 2} ${cx - nk / 2} ${cy + h / 2} ${cx - nk} ${cy + h / 2} L ${x0} ${cy + h / 2} Z`;
  const g0 = cx - 165;
  const g1 = cx + 165;
  const s0 = g0 - 23 * k;
  const s1 = g1 + 23 * k;
  return (
    <svg viewBox="0 0 520 220" width={520} height={220}>
      <defs>
        <clipPath id="barclip">
          <path d={top + bottom} />
        </clipPath>
      </defs>
      <path d={top + bottom} fill="#D9DEE3" stroke="var(--ink)" strokeWidth={1.6} />
      <g clipPath="url(#barclip)">
        {Array.from({ length: 34 }, (_, i) => {
          const x = x0 + 8 + i * ((L - 16) / 33);
          return <line key={i} x1={x - 5} y1={cy + h / 2} x2={x + 5} y2={cy - h / 2} stroke="var(--steel)" strokeWidth={1.4} />;
        })}
      </g>
      {/* pull arrows */}
      <g stroke="var(--ink)" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M ${x0 - 12} ${cy} L ${x0 - 52} ${cy} M ${x0 - 40} ${cy - 10} L ${x0 - 52} ${cy} L ${x0 - 40} ${cy + 10}`} />
        <path d={`M ${x1 + 12} ${cy} L ${x1 + 52} ${cy} M ${x1 + 40} ${cy - 10} L ${x1 + 52} ${cy} L ${x1 + 40} ${cy + 10}`} />
      </g>
      {/* gauge marks and the dimension */}
      <g opacity={label}>
        <line x1={s0} y1={cy - h / 2 - 8} x2={s0} y2={cy - h / 2 - 50} stroke="var(--red)" strokeWidth={1.4} />
        <line x1={s1} y1={cy - h / 2 - 8} x2={s1} y2={cy - h / 2 - 50} stroke="var(--red)" strokeWidth={1.4} />
        <line x1={g0} y1={cy - h / 2 - 22} x2={g1} y2={cy - h / 2 - 22} stroke="var(--steel)" strokeWidth={1.2} strokeDasharray="4 4" />
        <line x1={s0} y1={cy - h / 2 - 38} x2={s1} y2={cy - h / 2 - 38} stroke="var(--red)" strokeWidth={1.6} />
        <text x={cx} y={cy - h / 2 - 50} textAnchor="middle" fontFamily="var(--font-serif)" fontStyle="italic" fontSize={24} fill="var(--red)">
          elongation
        </text>
      </g>
    </svg>
  );
}

export function WorldCutaway({ t }: { t: number }) {
  // Camera, from the whole block to the beam-column joint on floor one.
  const push = easeInOut(win(t, 3.6, 2.4));
  const drift = easeInOut(win(t, 8.2, 6)) * 0.18;
  const s = 1 + 3.6 * push + drift;
  const cx = 800 + (JOINT.x - 800) * push;
  const cy = 480 + (JOINT.y - 480) * push;
  const shakeK = win(t, 6.0, 0.8);
  const shake = shakeK > 0 && shakeK < 1 ? 9 * (1 - shakeK) * Math.sin(shakeK * Math.PI * 2 * 6) : 0;
  const cage = clamp01((s - 2.4) / 1.2);
  const red = easeOut(win(t, 6.8, 0.4));
  const neck = easeInOut(win(t, 6.9, 1.2));
  const inset = easeOut(win(t, 6.6, 0.5));
  const dim = easeOut(win(t, 7.7, 0.4));
  const tagLift = easeOut(win(t, 9.2, 0.6));
  const link = win(t, 9.6, 0.7);
  const strip = easeOut(win(t, 9.6, 0.6));
  const chip = easeOut(win(t, 1.0, 0.4));
  const blockLabel = easeOut(win(t, 2.7, 0.4)) * (1 - win(t, 3.6, 0.4));
  const jointLabel = easeOut(win(t, 5.4, 0.4)) * (1 - inset * 0.0);

  // Where the red bar sits on screen once the camera has arrived, for the leader line.
  const barScreen = { x: 800 + (JOINT.x + COL_W / 2 - 4 - cx) * s + shake, y: 450 + (640 - cy) * s };

  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      <svg viewBox="0 0 1600 900" className="absolute inset-0 h-full w-full">
        <g transform={`translate(${shake} 0)`}>
          <g transform={`translate(800 450) scale(${s}) translate(${-cx} ${-cy})`}>
            <Building t={t} />
            <JointCage show={cage} red={red} />
          </g>
        </g>
        {/* seismograph trace along the foot of the frame */}
        <g opacity={0.9 * easeOut(win(t, 5.3, 0.5)) * (1 - easeOut(win(t, 7.8, 0.6)))}>
          <path
            d={Array.from({ length: 161 }, (_, i) => {
              const x = 80 + i * 9;
              const local = (x - 80) / 1440;
              const amp = shakeK > 0 && shakeK < 1 ? 16 * Math.sin(Math.PI * local) * (1 - shakeK) : 0;
              const y = 872 + amp * Math.sin(i * 1.7 + t * 40);
              return `${i ? "L" : "M"} ${x} ${y.toFixed(1)}`;
            }).join(" ")}
            fill="none"
            stroke="var(--steel)"
            strokeWidth={1.4}
          />
        </g>
        {/* leader from the bar to the inset */}
        <path d={`M ${barScreen.x} ${barScreen.y} L 1000 640`} stroke="var(--red)" strokeWidth={1.6} strokeDasharray="5 5" fill="none" opacity={inset} />
      </svg>

      {/* chip, the place */}
      <div className="absolute left-14 top-12 flex flex-col gap-1.5" style={{ opacity: chip, transform: `translateY(${(1 - chip) * 10}px)` }}>
        <div className="flex items-center gap-3 rounded-md border border-rule-strong bg-surface/95 px-4 py-2.5 shadow-[0_1px_0_rgba(0,0,0,0.04)]">
          <span className="font-sans text-[19px] font-semibold text-ink">{STATS.city}</span>
          <span className="h-4 w-px bg-rule-strong" />
          <span className="font-sans text-[19px] text-ink">Zone {romanWords[STATS.zone]}</span>
          <span className="h-4 w-px bg-rule-strong" />
          <span className="tnum font-mono text-[18px] text-ink">Z = {STATS.z.toFixed(2)}</span>
        </div>
        <span className="w-fit rounded bg-paper/95 px-1.5 py-0.5 font-mono text-[15px] text-muted">IS 1893 (Part 1):2016, Annex E</span>
      </div>

      {/* the seismograph's label, on paper so no drawing line crosses it */}
      <div
        className="absolute left-14 rounded-md bg-paper px-3 py-1 font-sans text-[19px] font-medium text-ink shadow-[0_0_0_1px_var(--rule)]"
        style={{ top: 812, opacity: easeOut(win(t, 5.3, 0.5)) * (1 - easeOut(win(t, 7.8, 0.6))) }}
      >
        Ground motion
      </div>

      {/* labels */}
      <div className="absolute max-w-[250px] font-serif text-[22px] italic leading-snug text-ink" style={{ left: 1290, top: 300, opacity: blockLabel }}>
        Three-storey RC frame, a new school block
      </div>
      <div
        className="absolute left-14 top-[146px] rounded-md bg-paper/92 px-3 py-1.5 font-serif text-[24px] italic text-ink shadow-[0_0_0_1px_var(--rule)]"
        style={{ opacity: jointLabel * (1 - tagLift) }}
      >
        Beam-column joint, column bar in red
      </div>

      {/* inset, one bar under tension */}
      <div
        className="absolute rounded-lg border border-rule-strong bg-surface shadow-[0_18px_40px_-24px_rgba(24,33,43,0.45)]"
        style={{ left: 1000, top: 450, width: 540, height: 262, padding: "14px 10px 6px", opacity: inset, transform: `translateY(${(1 - inset) * 24}px)` }}
      >
        <div className="smallcaps px-3">One TMT bar, pulled in an earthquake</div>
        <Specimen k={neck} label={dim} />
        {/* bundle tag */}
        <div
          className="absolute flex items-center gap-2 rounded-[5px] border-[1.5px] border-ink bg-gold-wash px-3 py-1.5 font-mono text-[16px] text-ink"
          style={{
            right: 36,
            top: 196 - tagLift * 8,
            opacity: inset,
            transform: `rotate(${-5 + tagLift * 5}deg)`,
            boxShadow: tagLift > 0 ? `0 ${8 * tagLift}px ${14 * tagLift}px -8px rgba(24,33,43,0.45)` : undefined,
          }}
        >
          <span className="inline-block h-2.5 w-2.5 rounded-full border-[1.5px] border-ink bg-paper" />
          bundle tag, clause 4.2
        </div>
      </div>

      {/* link from the tag to the tender line */}
      <svg viewBox="0 0 1600 900" className="pointer-events-none absolute inset-0 h-full w-full">
        <path
          d="M 1380 700 C 1380 740 1320 742 1270 766"
          stroke="var(--ink)"
          strokeWidth={1.6}
          fill="none"
          strokeDasharray="6 6"
          pathLength={1}
          style={{ strokeDasharray: `${link} 1` }}
          opacity={link > 0 ? 1 : 0}
        />
      </svg>

      {/* the tender line that buys the steel */}
      <div
        className="absolute left-14 right-14 rounded-md border border-rule-strong bg-paper-deep px-6 py-4"
        style={{ bottom: 44, opacity: strip, transform: `translateY(${(1 - strip) * 60}px)` }}
      >
        <div className="smallcaps mb-1.5">One tender line buys this steel</div>
        <p className="font-serif text-[21px] leading-[1.45] text-ink">{SAMPLE.clauseText}</p>
      </div>
    </div>
  );
}
