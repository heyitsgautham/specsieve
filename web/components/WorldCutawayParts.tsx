"use client";
// The drawn pieces of scene 01: the school block's frame, the bars inside its beam-column joint
// and the specimen pulled until it necks. WorldCutaway.tsx places them on the camera's path.
import { clamp01, easeOut, win } from "@/lib/clock";

const GROUND = 700;
const LEVELS = [560, 420, 280]; // floor 1, floor 2, roof
const COLS = Array.from({ length: 6 }, (_, i) => 360 + i * 176);
export const COL_W = 22;
const BEAM_D = 26;
const SLAB = 14;
export const JOINT = { x: COLS[1], y: LEVELS[0] + BEAM_D / 2 };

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

export function Building({ t }: { t: number }) {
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
export function JointCage({ show, red }: { show: number; red: number }) {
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
export function Specimen({ k, label }: { k: number; label: number }) {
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
