"use client";
// The certification the steel needs before it reaches site, from the steel quality control order.
import { QCO } from "@specsieve/engine/core";
import { STATS } from "@/lib/engine";

const fmtDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function CertCard({ k }: { k: number }) {
  return (
    <section
      className="rounded-lg border-[1.5px] border-gold/60 bg-surface shadow-[0_18px_36px_-28px_rgba(161,98,7,0.7)]"
      style={{ opacity: k, transform: `translateX(${(1 - k) * 36}px)` }}
    >
      <header className="flex items-center justify-between border-b border-gold/30 bg-gold-wash/70 px-4 py-2.5">
        <span className="smallcaps" style={{ color: "var(--gold)" }}>
          Mandatory certification
        </span>
        <span className="font-mono text-[14px] text-gold">{STATS.qcoYear}</span>
      </header>
      <div className="space-y-2.5 px-4 py-3.5">
        <p className="font-serif text-[19px] font-semibold leading-snug text-ink">{QCO.name}</p>
        <p className="tnum font-mono text-[15px] text-ink">
          {QCO.soNumber}, {fmtDate(QCO.dated)}
        </p>
        <p className="font-sans text-[15px] leading-snug text-ink">
          Serial {QCO.serial} covers {QCO.standard} bars and wires, {QCO.minSizeMm} mm and above.
        </p>
        <p className="font-sans text-[15px] leading-snug text-ink">
          BIS {QCO.mark} under a licence, {QCO.scheme.split(",")[0]}.
        </p>
        <p className="rounded-md bg-gold-wash px-3 py-2 font-sans text-[15px] font-medium leading-snug text-gold">
          Check the licence scope on BIS Care at delivery.
        </p>
      </div>
    </section>
  );
}
