"use client";
// The clause on a ruled sheet, with tracked changes in pencil colours. Each insertion carries
// the chip of the clause it cites. Rejecting a change in the app puts the original text back.
import { useState } from "react";
import { buildFixes } from "@specsieve/engine/core";
import { ANALYSIS, SAMPLE, solveSample } from "@/lib/engine";
import type { WsState } from "@/lib/scenes";
import { cn } from "@/lib/utils";

const FIXES = buildFixes(SAMPLE.clauseText).fixes;
const LABEL = new Map(FIXES.map((f) => [f.id, f.label]));

function Underlined({ text, k }: { text: string; k: number }) {
  return (
    <span
      style={{
        backgroundImage: "linear-gradient(var(--red), var(--red)), linear-gradient(rgba(194,65,12,0.5), rgba(194,65,12,0.5))",
        backgroundRepeat: "no-repeat",
        backgroundSize: `${k * 100}% 3px, ${k * 97}% 1.5px`,
        backgroundPosition: "0 calc(100% - 1px), 4px calc(100% + 2px)",
        boxDecorationBreak: "clone",
        WebkitBoxDecorationBreak: "clone",
        color: k > 0.5 ? "var(--red)" : undefined,
        transition: "color 200ms",
      }}
    >
      {text}
    </span>
  );
}

export function ClauseText({ state, onReject, film, dense = false }: { state: WsState; onReject?: (fixId: string) => void; film: boolean; dense?: boolean }) {
  const s = solveSample(state.applied);
  const phrase = ANALYSIS.gradePhrase.text;
  // Changes already in place when the pane mounts do not replay their landing animation.
  const [initial] = useState(() => new Set(state.applied));
  const land = (fixId: string | undefined, cls: string) => (fixId && initial.has(fixId) ? "" : cls);
  // Keep segments are keyed by the change before them, so applying a fix never moves an
  // existing tracked change in the DOM, which would restart its landing animation.
  const keepKeys = s.segments.map((_, i) => `keep-after-${s.segments.slice(0, i).findLast((x) => x.kind !== "keep")?.fixId ?? "start"}`);
  return (
    <p
      className={cn("ruled relative font-serif text-ink", dense ? "text-[18px]" : film ? "text-[20px]" : "text-[19px]")}
      style={{
        ["--lh" as string]: dense ? "31px" : "36px",
        lineHeight: dense ? "31px" : "36px",
        paddingLeft: 60,
        paddingRight: 8,
        ["--rule-offset" as string]: "0px",
      }}
    >
      {s.segments.map((seg, i) => {
        const keepKey = keepKeys[i];
        if (seg.kind === "keep") {
          const at = seg.text.indexOf(phrase);
          if (at < 0 || state.underline <= 0) return <span key={keepKey}>{seg.text}</span>;
          return (
            <span key={keepKey}>
              {seg.text.slice(0, at)}
              <Underlined text={phrase} k={state.underline} />
              {seg.text.slice(at + phrase.length)}
            </span>
          );
        }
        if (seg.kind === "del") {
          return (
            <span
              key={`${seg.fixId}-del`}
              className={cn("trk-del", land(seg.fixId, "animate-[del-land_420ms_var(--ease-out)_both]"))}
              style={{
                opacity: state.clean ? 0 : 1,
                fontSize: state.clean ? 0 : undefined,
                lineHeight: state.clean ? 0 : undefined,
                marginRight: state.clean || !/^[A-Za-z0-9]/.test(s.segments[i + 1]?.text ?? "") ? 0 : "0.3em",
                transition: "opacity 260ms, font-size 380ms 180ms, margin 380ms 180ms",
              }}
            >
              {seg.text}
            </span>
          );
        }
        const cert = seg.fixId === "fix-certification";
        return (
          <span key={`${seg.fixId}-ins`} className={land(seg.fixId, "animate-[ins-land_480ms_var(--ease-out)_both]")}>
            {seg.text.startsWith(". ") && <span className={state.clean ? "" : "text-green"}>. </span>}
            <span
              className={cn(state.clean ? "" : "trk-ins", "rounded-[3px] transition-[color,background-color] duration-300")}
              style={{
                color: state.clean ? "var(--ink)" : undefined,
                backgroundColor: cert && state.glow ? "rgba(161,98,7,0.18)" : undefined,
                boxShadow: cert && state.glow ? "0 0 0 3px rgba(161,98,7,0.18)" : undefined,
              }}
            >
              {seg.text.replace(/^\. /, "")}
            </span>
            {LABEL.get(seg.fixId!) && (
              <span className="cite-chip" title="The clause this change cites">
                {LABEL.get(seg.fixId!)}
              </span>
            )}
            {cert && state.glow && (
              <span
                className="cite-chip animate-[ins-land_420ms_var(--ease-out)_both]"
                style={{ color: "var(--gold)", background: "var(--gold-wash)", borderColor: "rgba(161,98,7,0.45)", whiteSpace: "normal" }}
              >
                check licence scope on BIS Care
              </span>
            )}
            {onReject && !film && (
              <button
                onClick={() => onReject(seg.fixId!)}
                className="helper ml-1 rounded px-1 align-[3px] font-sans text-[14px] text-muted underline decoration-dotted underline-offset-2 hover:text-red"
              >
                reject
              </button>
            )}
          </span>
        );
      })}
    </p>
  );
}

export function ClausePane({ state, film, onReject, dense = false }: { state: WsState; film: boolean; onReject?: (fixId: string) => void; dense?: boolean }) {
  const k = state.clauseIn;
  return (
    <section className="rounded-lg border border-rule bg-surface shadow-[0_1px_0_rgba(24,33,43,0.03)]">
      <header className="flex items-center justify-between gap-3 whitespace-nowrap border-b border-rule px-5 py-3">
        <span className="smallcaps text-ink">Clause 4.2</span>
        <span className="rounded border border-red/50 px-2 py-0.5 font-mono text-[14px] text-red">Sample written for this demo</span>
      </header>
      <div className="px-3 pb-3 pt-2.5" style={{ minHeight: 110 }}>
        {k <= 0 ? (
          <p
            className="ruled py-0 pl-[60px] font-serif text-[19px] italic leading-[36px] text-muted/70"
            style={{ ["--lh" as string]: "36px", ["--rule-offset" as string]: "0px" }}
          >
            Paste a tender clause
          </p>
        ) : (
          <div style={{ opacity: k, transform: `translateY(${(1 - k) * 8}px)` }}>
            <ClauseText state={state} film={film} onReject={onReject} dense={dense} />
          </div>
        )}
      </div>
    </section>
  );
}
