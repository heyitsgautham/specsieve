"use client";
// Scene 07. How we built it, one verified source per card.
import { MODEL_NAME } from "@/lib/model";
import { STATS } from "@/lib/engine";
import { easeInOut, easeOut, win } from "@/lib/clock";

const CARDS = [
  {
    title: "IS 1786:2008, Table 3",
    lines: ["As Amendment 3 substituted it, March 2017", `All ${STATS.tableValuesTested} entries typed and pinned by a test`],
    src: "archive.org, gov.in.is.1786.2008",
  },
  {
    title: "IS 13920:2016, Amendment 2",
    lines: ["November 2020, clause 5.3.1", "Elongation, strength ratio and permitted grades"],
    src: "archive.org, gov.in.is.13920.2016",
  },
  {
    title: STATS.qcoName,
    lines: [`${STATS.qcoSo}, serial 11`, "BIS Standard Mark on IS 1786 bars"],
    src: "steel.gov.in",
  },
  {
    title: "Multilingual MiniLM embeddings",
    lines: [MODEL_NAME, "Hindi and English, run at build time"],
    src: "huggingface.co",
  },
];

export function SourceCards({ t }: { t: number }) {
  const push = 1 + 0.03 * easeInOut(win(t, 0, 15));
  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      <div className="absolute inset-0 flex flex-col justify-center px-[120px]" style={{ transform: `scale(${push})` }}>
        <div className="mb-8 flex items-baseline gap-4" style={{ opacity: easeOut(win(t, 0, 0.5)) }}>
          <h2 className="font-serif text-[40px] font-semibold text-ink">How we built it</h2>
          <span className="font-sans text-[19px] text-muted">One published source behind each number</span>
        </div>
        <div className="grid grid-cols-2 gap-6">
          {CARDS.map((c, i) => {
            const k = easeOut(win(t, 0.5 + i * 2.6, 0.6));
            return (
              <div
                key={c.title}
                className="rounded-xl border border-rule-strong bg-surface px-8 py-7 shadow-[0_20px_44px_-34px_rgba(24,33,43,0.5)]"
                style={{ opacity: k, transform: `translateY(${(1 - k) * 26}px)` }}
              >
                <div className="flex items-start justify-between gap-6">
                  <h3 className="font-serif text-[27px] font-semibold leading-tight text-ink">{c.title}</h3>
                  <span className="mt-1.5 font-mono text-[16px] text-muted">0{i + 1}</span>
                </div>
                {c.lines.map((l, j) => (
                  <p key={l} className={j === 0 ? "mt-3 font-sans text-[19px] text-ink" : "tnum mt-1 font-sans text-[19px] text-muted"}>
                    {l}
                  </p>
                ))}
                <p className="mt-5 font-mono text-[16px] text-blue">{c.src}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
