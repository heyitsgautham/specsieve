"use client";
// Scene 08 in film mode. The sieve mark draws itself, then the product, the tagline, the honesty
// line and the team rise in.
import { BRAND } from "@/lib/brand";
import { easeInOut, easeOut, win } from "@/lib/clock";

function DrawnLogo({ t, size }: { t: number; size: number }) {
  const ring = easeInOut(win(t, 0, 0.9));
  const mesh = [8, 12, 16, 20, 24].map((_, i) => easeInOut(win(t, 0.35 + i * 0.08, 0.5)));
  const cell = easeOut(win(t, 1.0, 0.35));
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <clipPath id="end-sieve">
          <circle cx="16" cy="16" r="11.5" />
        </clipPath>
      </defs>
      <circle
        cx="16"
        cy="16"
        r="13.5"
        fill="var(--surface)"
        stroke="var(--ink)"
        strokeWidth="2.2"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - ring}
        transform="rotate(-90 16 16)"
      />
      <g clipPath="url(#end-sieve)" stroke="var(--steel)" strokeWidth="1.1">
        {[8, 12, 16, 20, 24].map((v, i) => (
          <g key={v}>
            <line x1={v} y1="2" x2={v} y2={2 + 28 * mesh[i]} />
            <line x1="2" y1={v} x2={2 + 28 * mesh[i]} y2={v} />
          </g>
        ))}
      </g>
      <rect x="16" y={12 - 6 * (1 - cell)} width="4" height="4" fill="var(--red)" opacity={cell} />
    </svg>
  );
}

export function End({ t }: { t: number }) {
  const a = easeOut(win(t, 0, 0.8));
  const b = easeOut(win(t, 1.1, 0.6));
  const c = easeOut(win(t, 1.7, 0.6));
  const push = 1 + 0.02 * easeInOut(win(t, 0, 6));
  const event = [BRAND.ps, BRAND.event].filter(Boolean).join(" · ");
  return (
    <div className="paper-grain flex h-full w-full flex-col items-center justify-center" style={{ transform: `scale(${push})` }}>
      <div className="flex items-center gap-5">
        <DrawnLogo t={t} size={80} />
        <h1 className="font-serif text-[84px] font-semibold tracking-tight text-ink" style={{ transform: `translateX(${(1 - a) * -14}px)` }}>
          {BRAND.product}
        </h1>
      </div>
      <p className="mt-3 font-serif text-[32px] italic text-ink/85" style={{ opacity: b }}>
        {BRAND.tagline}
      </p>
      <div className="mt-14 flex flex-col items-center gap-2" style={{ opacity: c, transform: `translateY(${(1 - c) * 10}px)` }}>
        <span className="rounded border border-red/50 px-3 py-1 font-mono text-[18px] text-red">Working prototype on a sample tender</span>
        <span className="mt-5 font-sans text-[26px] font-semibold text-ink">GK Dry Run</span>
        <span className="font-sans text-[21px] text-muted">Saveetha Engineering College, Chennai</span>
        {event && <span className="mt-3 font-mono text-[17px] text-muted">{event}</span>}
      </div>
    </div>
  );
}
