"use client";
// Three counters on top of the right pane. They roll with tabular digits when a value changes,
// and keep the value they started from beside them once it moves.
import { useState } from "react";
import { useNow, easeOut } from "@/lib/clock";
import { cn } from "@/lib/utils";

function Rolling({ value, tone }: { value: number; tone: "ink" | "red" | "green" }) {
  const now = useNow();
  const [tw, setTw] = useState({ from: value, to: value, at: now });
  if (tw.to !== value) setTw({ from: shown(tw, now), to: value, at: now });
  const v = shown(tw, now);
  return <span className={cn("tnum font-mono leading-none", tone === "red" ? "text-red" : tone === "green" ? "text-green" : "text-ink")}>{v}</span>;
}

function shown(tw: { from: number; to: number; at: number }, now: number) {
  const k = easeOut((now - tw.at) / 650);
  return Math.round(tw.from + (tw.to - tw.from) * k);
}

export interface CounterSpec {
  label: string;
  value: number;
  visible: boolean;
  from?: number; // shown as "from 8" once the value has moved
  tone: "ink" | "red" | "green";
}

export function Counters({ items, film }: { items: CounterSpec[]; film: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((c) => (
        <div key={c.label} className="grid grid-cols-[96px_1fr] items-center gap-3 rounded-lg border border-rule bg-surface px-4 py-2.5">
          <div
            className={cn("flex items-center", film ? "h-[58px] text-[56px]" : "h-[50px] text-[48px]")}
            style={{ opacity: c.visible ? 1 : 0.18, transition: "opacity 240ms" }}
          >
            {c.visible ? <Rolling value={c.value} tone={c.tone} /> : <span className="font-mono text-muted">·</span>}
          </div>
          <div>
            <div className="font-sans text-[17px] font-medium leading-tight text-ink">{c.label}</div>
            {c.visible && c.from !== undefined && c.from !== c.value && (
              <div className="tnum mt-0.5 font-mono text-[15px] text-muted" style={{ animation: "rise-in 300ms var(--ease-out) 450ms both" }}>
                from {c.from}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
