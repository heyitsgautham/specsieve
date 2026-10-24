"use client";
// The workspace in four stages, read, supplier's view, allied and certification, export.
// Film mode lights only the panes in the spotlight and hides the helper text.
import { BRAND } from "@/lib/brand";
import { BEFORE, STATS, counts, solveSample } from "@/lib/engine";
import type { PaneId, Stage, WsState } from "@/lib/scenes";
import { cn } from "@/lib/utils";
import { AlliedTable } from "./AlliedTable";
import { CertCard } from "./CertCard";
import { ClausePane } from "./ClausePane";
import { Counters } from "./Counters";
import { ExportSheet } from "./ExportSheet";
import { FixList } from "./FixList";
import { GradeStrip } from "./GradeStrip";
import { EditionTimeline } from "./EditionTimeline";
import { Logo } from "./Logo";
import { MatchList } from "./MatchList";
import { ParsePanel } from "./ParsePanel";
import { SiteField } from "./SiteField";

const TABS: { id: Stage; label: string }[] = [
  { id: "read", label: "Read" },
  { id: "supplier", label: "Supplier's view" },
  { id: "allied", label: "Allied and marks" },
  { id: "export", label: "Export" },
];

export interface WorkspaceProps {
  state: WsState;
  film: boolean;
  onStage?: (s: Stage) => void;
  onApply?: (fixId: string) => void;
  onReject?: (fixId: string) => void;
}

export function Workspace({ state, film, onStage, onApply, onReject }: WorkspaceProps) {
  const lit = (p: PaneId) => !film || !state.spotlight || state.spotlight.includes(p);
  const now = counts(solveSample(state.applied));
  const before = counts(BEFORE);
  const below = state.stage === "read" ? 0 : Math.min(state.red, now.below);
  const compact = state.compact ?? (state.stage !== "read" && state.applied.length > 0);

  return (
    <div className={cn("paper-grain flex h-full w-full flex-col", film && "film")}>
      <header className="flex h-[60px] shrink-0 items-center justify-between border-b border-rule bg-paper/80 px-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <Logo size={28} />
            <span className="font-serif text-[23px] font-semibold tracking-tight text-ink">{BRAND.product}</span>
          </div>
          <span className="h-5 w-px bg-rule-strong" />
          <span className="font-sans text-[16px] text-ink">New school block, tender section 4</span>
          {BRAND.ps && <span className="helper font-mono text-[14px] text-muted">{BRAND.ps}</span>}
        </div>
        <nav className="flex items-center gap-1 rounded-lg border border-rule bg-surface p-1">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              onClick={() => onStage?.(t.id)}
              disabled={film}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-1.5 font-sans text-[15px] transition-colors duration-200",
                state.stage === t.id ? "bg-ink text-paper" : "text-muted hover:text-ink",
              )}
            >
              <span className="tnum font-mono text-[14px] opacity-70">{i + 1}</span>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,34fr)_minmax(0,42fr)_minmax(0,24fr)] gap-4 p-4">
        <div className={cn("pane flex min-h-0 flex-col gap-4 overflow-y-auto", !lit("left") && "pane-dim")}>
          <ClausePane state={state} film={film} onReject={onReject} dense={compact} />
          <SiteField state={state} compact={compact} />
          {!compact && <ParsePanel shown={state.stage === "read" ? state.parse : 4} />}
        </div>

        <div className={cn("pane min-h-0 overflow-y-auto rounded-lg border border-rule bg-surface/70 p-5", !lit("middle") && "pane-dim")}>
          {state.stage === "read" && <MatchList shown={state.hits} pulseHit={state.pulseHit} editionChip={state.editionChip} />}
          {state.stage === "supplier" && <GradeStrip state={state} film={film} />}
          {state.stage === "allied" && <AlliedTable shown={state.alliedRows} amber={state.amber} />}
          {state.stage === "export" && <ExportSheet state={state} />}
        </div>

        <div className={cn("pane flex min-h-0 flex-col gap-3 overflow-y-auto", !lit("right") && "pane-dim")}>
          {state.stage === "read" ? (
            <EditionTimeline k={state.editionChip} />
          ) : (
            <>
              <Counters
                film={film}
                items={[
                  {
                    label: "grades admitted",
                    value: now.admitted,
                    visible: state.showAdmitted,
                    from: before.admitted,
                    tone: now.admitted > 1 ? "ink" : "green",
                  },
                  {
                    label: `below ${STATS.elongationMin}\u00a0% elongation`,
                    value: below,
                    visible: state.showBelow,
                    from: state.applied.includes("fix-grade") ? before.below : undefined,
                    tone: below > 0 ? "red" : "green",
                  },
                  { label: "open gaps", value: now.gaps, visible: state.showGaps, from: before.gaps, tone: now.gaps > 0 ? "red" : "green" },
                ]}
              />
              {state.stage === "allied" ? <CertCard k={state.cert} /> : <FixList state={state} film={film} onApply={onApply} onReject={onReject} />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
