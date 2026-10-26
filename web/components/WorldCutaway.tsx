"use client";
// Scene 01. A three-storey RC school block draws itself, the camera pushes into a beam-column
// joint, the frame shakes once, and one bar necks under the word "elongation". Its bundle tag
// then links to the tender line that buys the steel. Every frame is a function of t.
import { SAMPLE, STATS } from "@/lib/engine";
import { clamp01, easeInOut, easeOut, win } from "@/lib/clock";
import { Building, COL_W, JOINT, JointCage, Specimen } from "./WorldCutawayParts";

const romanWords: Record<string, string> = { II: "II", III: "III", IV: "IV", V: "V" };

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
