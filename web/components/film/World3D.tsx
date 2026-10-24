"use client";
// Scene 01 in film mode. The 3D block from school-scene.ts fills the frame, and every word is HTML
// placed over it from the same camera, so the labels stay on their objects and the recorder
// counts them. The WebGL frame is drawn in a layout effect, in the same task as the labels.
import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { SAMPLE, STATS } from "@/lib/engine";
import { clamp01, easeInOut, easeOut, win } from "@/lib/clock";
import { FOCUS, STAGE_H, STAGE_W, T, cameraFor, gaugeMarks, rig, toStage } from "./school-rig";
import { World } from "./school-scene";

/** When the place chip appears, shared with the numbers summary. */
export const CHIP_AT = 0.7;

export function World3D({ t }: { t: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);

  useLayoutEffect(() => {
    if (!canvas.current) return;
    world.current = new World(canvas.current, window.devicePixelRatio || 1);
    return () => {
      world.current?.dispose();
      world.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    world.current?.render(t);
  }, [t]);

  const r = rig(t);
  const cam = cameraFor(r);
  const chip = easeOut(win(t, CHIP_AT, 0.5));
  const block = easeOut(win(t, 1.8, 0.5)) * (1 - easeOut(win(t, 6.0, 0.4)));
  const blockAt = toStage(cam, new THREE.Vector3(10.6, 11.6, 3.8));
  const quake = easeOut(win(t, T.quake, 0.4)) * (1 - easeOut(win(t, T.quakeEnd - 0.4, 0.5)));
  const steel = easeOut(win(t, T.xray + 0.3, 0.4)) * (1 - easeOut(win(t, T.lift + 0.2, 0.4)));
  const steelAt = toStage(cam, new THREE.Vector3(FOCUS.x + 0.14, 2.75, FOCUS.z + 0.11));
  const dim = easeOut(win(t, T.pull + 0.1, 0.4));
  const g = gaugeMarks(r);
  const [a0, a1] = g.now.map((p) => toStage(cam, p));
  const [b0, b1] = g.before.map((p) => toStage(cam, p));
  const strip = easeOut(win(t, T.strip, 0.6));

  return (
    <div className="relative h-full w-full overflow-hidden bg-paper">
      <canvas ref={canvas} width={STAGE_W} height={STAGE_H} className="absolute inset-0 h-full w-full" />

      {/* the place, with the zone from IS 1893 */}
      <div
        className="absolute left-14 top-12 flex items-center gap-3 rounded-md border border-rule-strong bg-surface/95 px-4 py-2.5 shadow-[0_1px_0_rgba(0,0,0,0.04)]"
        style={{ opacity: chip, transform: `translateY(${(1 - chip) * 10}px)` }}
      >
        <span className="font-sans text-[20px] font-semibold text-ink">{STATS.city}</span>
        <span className="h-4 w-px bg-rule-strong" />
        <span className="font-sans text-[20px] text-ink">Zone {STATS.zone}</span>
        <span className="h-4 w-px bg-rule-strong" />
        <span className="tnum font-mono text-[19px] text-ink">Z = {STATS.z.toFixed(2)}</span>
      </div>

      {/* what the block is */}
      <div
        className="absolute max-w-[300px] font-serif text-[24px] italic leading-snug text-ink"
        style={{ left: blockAt.x + 18, top: blockAt.y - 70, opacity: block }}
      >
        Three-storey RC frame, a new school block
      </div>

      {/* the ground moving */}
      <svg viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity: quake }}>
        <path
          d={Array.from({ length: 181 }, (_, i) => {
            const x = 240 + i * 7;
            const local = i / 180;
            const s = t - T.quake;
            const env = clamp01(s / 0.6) * (1 - clamp01((t - (T.quakeEnd - 1.4)) / 1.4));
            const amp = 22 * env * Math.sin(Math.PI * local) * (0.55 + 0.45 * Math.sin(local * 9 + s * 3));
            const y = 846 + amp * Math.sin(i * 1.3 + s * 38);
            return `${i ? "L" : "M"} ${x} ${y.toFixed(1)}`;
          }).join(" ")}
          fill="none"
          stroke="var(--red)"
          strokeWidth={1.8}
        />
      </svg>
      <div
        className="absolute left-14 rounded-md bg-paper px-3 py-1 font-sans text-[20px] font-medium text-ink shadow-[0_0_0_1px_var(--rule)]"
        style={{ top: 828, opacity: quake }}
      >
        Ground motion
      </div>

      {/* the column, opened */}
      <div className="absolute flex items-center gap-3" style={{ left: steelAt.x + 10, top: steelAt.y - 20, opacity: steel }}>
        <span className="h-[1.5px] w-24 bg-ink" />
        <span className="font-serif text-[26px] italic text-ink">Column steel, one bar in red</span>
      </div>

      {/* the stretch, dimensioned between the gauge marks */}
      <svg viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity: dim }}>
        <line x1={b0.x} y1={b0.y - 46} x2={b1.x} y2={b1.y - 46} stroke="var(--steel)" strokeWidth={1.6} strokeDasharray="6 6" />
        <line x1={a0.x} y1={a0.y - 8} x2={a0.x} y2={a0.y - 92} stroke="var(--red)" strokeWidth={1.6} />
        <line x1={a1.x} y1={a1.y - 8} x2={a1.x} y2={a1.y - 92} stroke="var(--red)" strokeWidth={1.6} />
        <line x1={a0.x} y1={a0.y - 78} x2={a1.x} y2={a1.y - 78} stroke="var(--red)" strokeWidth={2} />
        <path d={`M ${a0.x + 12} ${a0.y - 84} L ${a0.x} ${a0.y - 78} L ${a0.x + 12} ${a0.y - 72}`} fill="none" stroke="var(--red)" strokeWidth={2} />
        <path d={`M ${a1.x - 12} ${a1.y - 84} L ${a1.x} ${a1.y - 78} L ${a1.x - 12} ${a1.y - 72}`} fill="none" stroke="var(--red)" strokeWidth={2} />
      </svg>
      <div
        className="absolute -translate-x-1/2 font-serif text-[34px] italic text-red"
        style={{ left: (a0.x + a1.x) / 2, top: (a0.y + a1.y) / 2 - 150, opacity: dim }}
      >
        elongation
      </div>

      {/* the tender line that buys this steel */}
      <div
        className="absolute left-14 right-14 rounded-md border border-rule-strong bg-paper-deep/95 px-6 py-4"
        style={{ bottom: 44, opacity: strip, transform: `translateY(${(1 - easeInOut(strip)) * 60}px)` }}
      >
        <div className="smallcaps mb-1.5 text-[15px]">One tender line buys this steel</div>
        <p className="font-serif text-[22px] leading-[1.45] text-ink">{SAMPLE.clauseText}</p>
      </div>
    </div>
  );
}
