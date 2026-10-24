"use client";
// The app shell. Outside film mode it is the working tool, with tabs and fixes to apply or reject.
// With ?film=1 and ?view=<scene>, each scene plays from its director on the page clock, and
// window.__story lets the recorder jump between scenes and read the numbers on screen.
import { useEffect, useRef, useState } from "react";
import { markScene, syncClock, useSceneTime } from "@/lib/clock";
import { COMPLETE, direct, isScene, type SceneId, type Stage as StageId } from "@/lib/scenes";
import { summary } from "@/lib/story";
import { FIX_ORDER } from "@/lib/engine";
import { EndCard } from "./EndCard";
import { FilmScene } from "./film/FilmScene";
import { filmSummary } from "./film/summary";
import { SourceCards } from "./SourceCards";
import { Stage } from "./Stage";
import { TenderPage } from "./TenderPage";
import { Workspace } from "./Workspace";
import { WorldCutaway } from "./WorldCutaway";

type View = SceneId | "app";

function SceneView({ view, film, onTime }: { view: SceneId; film: boolean; onTime: (t: number) => void }) {
  const t = useSceneTime();
  useEffect(() => {
    onTime(t);
  }, [t, onTime]);
  if (film) return <FilmScene view={view} t={t} />;
  const ws = direct(view, t);
  if (ws) {
    return (
      <div className="h-screen w-screen">
        <Workspace state={ws} film={film} />
      </div>
    );
  }
  return (
    <Stage>
      {view === "01-world" && <WorldCutaway t={t} />}
      {view === "02-today" && <TenderPage t={t} />}
      {view === "07-built" && <SourceCards t={t} />}
      {view === "08-end" && <EndCard t={t} />}
    </Stage>
  );
}

function App() {
  const [stage, setStage] = useState<StageId>("read");
  const [applied, setApplied] = useState<string[]>([]);
  const apply = (id: string) => setApplied((a) => (a.includes(id) ? a : FIX_ORDER.filter((f) => f === id || a.includes(f))));
  const reject = (id: string) => setApplied((a) => a.filter((f) => f !== id));
  return (
    <div className="h-screen w-screen">
      <Workspace state={{ ...COMPLETE, stage, applied, glow: stage === "allied" }} film={false} onStage={setStage} onApply={apply} onReject={reject} />
    </div>
  );
}

export function Studio({ initialView, film, at }: { initialView: string | null; film: boolean; at: number }) {
  const [view, setView] = useState<View>(isScene(initialView) ? initialView : "app");
  const tRef = useRef(0);
  const viewRef = useRef<View>(view);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    markScene(at * 1000);
    window.__story = {
      advance: () => syncClock(),
      setView: (v: string, offset?: unknown) => {
        if (v !== "app" && !isScene(v)) return;
        setView(v);
        viewRef.current = v;
        markScene(Number(offset) || 0);
      },
      summary: () => (viewRef.current === "app" ? {} : film ? filmSummary(viewRef.current, tRef.current) : summary(viewRef.current, tRef.current)),
    };
    return () => {
      delete window.__story;
    };
  }, [at, film]);

  if (view === "app") return <App />;
  return (
    <SceneView
      key={view}
      view={view}
      film={film}
      onTime={(t) => {
        tRef.current = t;
      }}
    />
  );
}
