"use client";
// Scene 03 in film mode. SpecSieve reads the site, typed in Hindi, and walks from the use and the
// city to the code the text never named. Chennai drops onto Zone III of a seismic zone scale, the
// earthquake code's bracket draws over the zones where it is mandatory, and IS 13920 lands.
import { USE_CODE, rule } from "@specsieve/engine/core";
import { SAMPLE, STATS, pct } from "@/lib/engine";
import { clamp01, easeInOut, easeOut, win } from "@/lib/clock";
import { Logo } from "../Logo";

const ZONES = ["II", "III", "IV", "V"] as const;
const MANDATORY = USE_CODE.scope.mandatoryZones as readonly string[];
const ELONGATION = rule("elongation-min").value as number;
/** Moments in the scene, in seconds, shared with the numbers summary. */
export const READ_AT = { pin: 5.2, rule: 10.4 };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// The scale's geometry on the 1600 x 900 stage.
const BASE = 610; // y of the scale's floor
const COL_X = (i: number) => 760 + i * 182;
const COL_W = 150;
const TAG_W = 112;
const TAG_H = 36;
const COL_H = (i: number) => 120 + i * 62;

export function ReadSite({ t }: { t: number }) {
  const card = easeOut(win(t, 0.1, 0.6));
  const chars = Math.floor(clamp01((t - 0.6) / 2.0) * SAMPLE.siteText.length);
  const gloss = easeOut(win(t, 2.9, 0.5)) * (1 - easeOut(win(t, 9.6, 0.5)));
  const chips = [3.4, 3.7, 4.0].map((s) => easeOut(win(t, s, 0.35)));
  const scale = ZONES.map((_, i) => easeOut(win(t, 0.5 + i * 0.12, 0.6)));
  const link = easeInOut(win(t, 4.6, 0.8));
  const pin = easeOut(win(t, READ_AT.pin, 0.5));
  const bracket = easeInOut(win(t, 6.3, 0.8));
  const bracketLabel = easeOut(win(t, 6.9, 0.4));
  const stamp = easeOut(win(t, 8.0, 0.32));
  const ruleIn = easeOut(win(t, READ_AT.rule, 0.5));
  const zi = ZONES.indexOf(STATS.zone as (typeof ZONES)[number]);
  const mand = ZONES.map((z, i) => (MANDATORY.includes(z) ? i : -1)).filter((i) => i >= 0);
  const bx0 = COL_X(mand[0]) - 4;
  const bx1 = COL_X(mand[mand.length - 1]) + COL_W + 4;
  const by = BASE - COL_H(3) - 56;
  const pinX = COL_X(zi) + COL_W / 2;
  const pinY = BASE - COL_H(zi) - 26 - (1 - pin) * 120;
  // The tag sits at the top of the pin; the curve from the site card ends at its left edge.
  const TAG_Y = BASE - COL_H(zi) - 26 - 44 + TAG_H / 2;
  const drift = 1 + 0.025 * easeInOut(win(t, 0, 14));

  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      <div className="absolute inset-0" style={{ transform: `scale(${drift})`, transformOrigin: "800px 450px" }}>
        {/* the site, as the officer typed it */}
        <div
          className="absolute left-[84px] top-[214px] w-[600px] rounded-xl border border-rule-strong bg-surface px-7 pb-7 pt-5 shadow-[0_24px_50px_-38px_rgba(24,33,43,0.5)]"
          style={{ opacity: card, transform: `translateY(${(1 - card) * 16}px)` }}
        >
          <div className="smallcaps text-[16px]">Site</div>
          <div className="mt-3 min-h-[62px] whitespace-nowrap font-deva text-[37px] leading-snug text-ink">
            {SAMPLE.siteText.slice(0, chars)}
            {chars < SAMPLE.siteText.length && <span className="ml-0.5 inline-block h-[38px] w-[3px] translate-y-[6px] bg-ink" />}
          </div>
          <div className="mt-2 font-sans text-[19px] text-muted" style={{ opacity: gloss }}>
            {SAMPLE.siteGloss}
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {[cap(STATS.siteUse), STATS.city].map((c, i) => (
              <span
                key={c}
                data-chip={i}
                className="rounded-md border border-ink/25 bg-paper px-3 py-1.5 font-sans text-[20px] font-medium text-ink"
                style={{ opacity: chips[i], transform: `translateY(${(1 - chips[i]) * 10}px)` }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        {/* from the city to its zone */}
        <svg viewBox="0 0 1600 900" className="pointer-events-none absolute inset-0 h-full w-full">
          <path
            d={`M 684 ${470} C 780 ${470}, ${pinX - 190} ${TAG_Y}, ${pinX - TAG_W / 2} ${TAG_Y}`}
            fill="none"
            stroke="var(--ink)"
            strokeWidth={1.6}
            strokeDasharray="6 7"
            pathLength={1}
            style={{ strokeDasharray: `${link} 1` }}
            opacity={link > 0 ? 0.55 : 0}
          />
        </svg>

        {/* the seismic zone scale */}
        <div className="absolute smallcaps text-[16px]" style={{ left: COL_X(0), top: BASE + 70, opacity: scale[0] }}>
          Seismic zone
        </div>
        {ZONES.map((z, i) => {
          const lit = i === zi && pin >= 1;
          const h = COL_H(i) * scale[i];
          return (
            <div key={z}>
              <div
                className="absolute rounded-t-md"
                style={{
                  left: COL_X(i),
                  top: BASE - h,
                  width: COL_W,
                  height: h,
                  background: lit ? "var(--red-wash)" : `rgba(107,122,138,${0.1 + i * 0.07})`,
                  borderStyle: "solid",
                  borderColor: lit ? "var(--red)" : "rgba(107,122,138,0.35)",
                  borderWidth: lit ? "2px 2px 0 2px" : "1px 1px 0 1px",
                  transition: "background-color 240ms, border-color 240ms",
                }}
              />
              <div
                className="absolute text-center font-serif font-semibold"
                style={{
                  left: COL_X(i),
                  width: COL_W,
                  top: BASE + 12,
                  fontSize: lit ? 46 : 34,
                  color: lit ? "var(--red)" : "var(--ink)",
                  opacity: scale[i],
                  transition: "font-size 240ms",
                }}
              >
                {z}
              </div>
            </div>
          );
        })}
        <div className="absolute h-[2px] bg-ink" style={{ left: COL_X(0) - 20, top: BASE, width: 4 * 182 + 8, opacity: scale[0] }} />

        {/* Chennai drops onto its zone */}
        <div className="absolute flex -translate-x-1/2 flex-col items-center" style={{ left: pinX, top: pinY - 44, opacity: pin }}>
          <span
            className="flex items-center justify-center rounded-md bg-ink font-sans text-[20px] font-semibold text-paper"
            style={{ width: TAG_W, height: TAG_H }}
          >
            {STATS.city}
          </span>
          <span className="h-[18px] w-[2px] bg-ink" />
          <span className="h-3 w-3 rounded-full border-2 border-ink bg-red" />
        </div>

        {/* where the earthquake code is mandatory */}
        <svg viewBox="0 0 1600 900" className="pointer-events-none absolute inset-0 h-full w-full">
          <path
            d={`M ${bx0} ${by + 22} L ${bx0} ${by} L ${bx1} ${by} L ${bx1} ${by + 22}`}
            fill="none"
            stroke="var(--blue)"
            strokeWidth={2.4}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - bracket}
          />
        </svg>
        <div
          className="absolute -translate-x-1/2 whitespace-nowrap font-sans text-[20px] font-semibold text-blue"
          style={{ left: (bx0 + bx1) / 2, top: by - 40, opacity: bracketLabel }}
        >
          Earthquake code required here
        </div>

        {/* the code the clause never named */}
        <div
          className="absolute left-[84px] top-[590px] w-[600px] rounded-xl border-2 border-blue bg-surface px-7 py-5 shadow-[0_24px_50px_-30px_rgba(29,78,216,0.45)]"
          style={{ opacity: stamp, transform: `rotate(${-1.5 * (1 - stamp)}deg) scale(${1.25 - 0.25 * stamp})`, transformOrigin: "30% 50%" }}
        >
          <div className="flex items-baseline gap-4">
            <span className="whitespace-nowrap font-mono text-[44px] font-bold leading-none text-blue">IS 13920</span>
            <span className="font-serif text-[24px] italic text-ink">earthquake design code</span>
          </div>
          <div className="mt-2.5 font-sans text-[18px] text-muted">From the use, not the text</div>
        </div>

        {/* its one rule for the steel, which the next scene tests */}
        <div
          className="absolute flex items-baseline gap-4"
          style={{ left: COL_X(0), top: 100, opacity: ruleIn, transform: `translateY(${(1 - ruleIn) * 14}px)` }}
        >
          <span className="font-serif text-[30px] text-ink">Column steel must stretch at least</span>
          <span className="tnum font-serif text-[56px] font-semibold leading-none text-red">{pct(ELONGATION)}</span>
        </div>
      </div>

      <div className="absolute left-14 top-11 flex items-center gap-3">
        <Logo size={34} />
        <span className="font-serif text-[30px] font-semibold text-ink">SpecSieve</span>
      </div>
    </div>
  );
}
