"use client";
// Scene 08. Product, tagline, the honesty line and the team.
import { BRAND } from "@/lib/brand";
import { easeOut, win } from "@/lib/clock";
import { Logo } from "./Logo";

export function EndCard({ t }: { t: number }) {
  const a = easeOut(win(t, 0.1, 0.6));
  const b = easeOut(win(t, 0.7, 0.6));
  const c = easeOut(win(t, 1.3, 0.6));
  const event = [BRAND.ps, BRAND.event].filter(Boolean).join(" · ");
  return (
    <div className="paper-grain flex h-full w-full flex-col items-center justify-center">
      <div className="flex items-center gap-5" style={{ opacity: a, transform: `translateY(${(1 - a) * 14}px)` }}>
        <Logo size={72} />
        <h1 className="font-serif text-[84px] font-semibold tracking-tight text-ink">{BRAND.product}</h1>
      </div>
      <p className="mt-3 font-serif text-[32px] italic text-ink/85" style={{ opacity: b }}>
        {BRAND.tagline}
      </p>
      <div className="mt-14 flex flex-col items-center gap-2" style={{ opacity: c }}>
        <span className="rounded border border-red/50 px-3 py-1 font-mono text-[18px] text-red">Working prototype on a sample tender</span>
        <span className="mt-5 font-sans text-[24px] font-semibold text-ink">GK Dry Run</span>
        <span className="font-sans text-[21px] text-muted">Saveetha Engineering College, Chennai</span>
        {event && <span className="mt-3 font-mono text-[17px] text-muted">{event}</span>}
      </div>
    </div>
  );
}
