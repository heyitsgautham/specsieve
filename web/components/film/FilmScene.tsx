"use client";
// Film mode, ?film=1. Each scene gets a story view built for watching, one big moving picture,
// the key number large and a few labels, instead of the working tool with its panels.
import { useSyncExternalStore } from "react";
import type { SceneId } from "@/lib/scenes";
import { Stage } from "../Stage";
import { Built } from "./Built";
import { End } from "./End";
import { FixPass } from "./FixPass";
import { Hero } from "./Hero";
import { Licence } from "./Licence";
import { ReadSite } from "./ReadSite";
import { Today } from "./Today";
import { World3D } from "./World3D";

const noop = () => () => {};

export function FilmScene({ view, t }: { view: SceneId; t: number }) {
  // The story views place labels from a 3D camera and other float maths, so they draw on the
  // client only. The server sends the empty stage, and the first client frame fills it.
  const client = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  if (!client) return <Stage>{null}</Stage>;
  return (
    <Stage>
      {view === "01-world" && <World3D t={t} />}
      {view === "02-today" && <Today t={t} />}
      {view === "03-read" && <ReadSite t={t} />}
      {view === "04-hero" && <Hero t={t} />}
      {view === "05-fix" && <FixPass t={t} />}
      {view === "06-allied" && <Licence t={t} />}
      {view === "07-built" && <Built t={t} />}
      {view === "08-end" && <End t={t} />}
    </Stage>
  );
}
