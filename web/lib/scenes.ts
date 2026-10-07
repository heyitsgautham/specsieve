// The film's scenes, and for each workspace scene a director that turns seconds into what is on
// screen. The app shows the same components outside film mode, with every reveal complete.
import { FIX_ORDER, MATCH, SAMPLE } from "./engine";

export const SCENES = ["01-world", "02-today", "03-read", "04-hero", "05-fix", "06-allied", "07-built", "08-end"] as const;
export type SceneId = (typeof SCENES)[number];
export const isScene = (v: unknown): v is SceneId => typeof v === "string" && (SCENES as readonly string[]).includes(v);

export type Stage = "read" | "supplier" | "allied" | "export";
export type PaneId = "left" | "middle" | "right";

export interface WsState {
  stage: Stage;
  spotlight: PaneId[] | null; // null lights every pane
  clauseIn: number; // 0..1, the paste
  siteChars: number; // characters of the site text typed so far
  chips: number; // reading chips shown
  parse: number; // parsed clause fields shown
  hits: number; // ranked standards shown
  pulseHit: string | null;
  editionChip: number; // 0..1
  underline: number; // 0..1, red pencil under the grade phrase
  barsMs: number; // ms since the grade bars began to grow
  line: number; // 0..1, the 14.5 % line drawing across
  red: number; // failing bars turned red so far
  showAdmitted: boolean;
  showBelow: boolean;
  showGaps: boolean;
  hatch: number; // 0..1
  worst: number; // 0..1, the worst-case card rising
  applied: string[];
  clean: boolean; // tracked deletions collapsed, the clause in its final form
  alliedRows: number;
  amber: boolean;
  cert: number; // 0..1, certification card sliding in
  glow: boolean; // the licence line in the clause
  compact: boolean | null; // left pane in its compact form, null to follow the fixes
}

const ALL = 1e9;
const at = (t: number, times: number[]) => times.filter((x) => t >= x).length;

export const COMPLETE: WsState = {
  stage: "read",
  spotlight: null,
  clauseIn: 1,
  siteChars: ALL,
  chips: ALL,
  parse: ALL,
  hits: ALL,
  pulseHit: null,
  editionChip: 1,
  underline: 1,
  barsMs: ALL,
  line: 1,
  red: ALL,
  showAdmitted: true,
  showBelow: true,
  showGaps: true,
  hatch: 1,
  worst: 1,
  applied: [],
  clean: false,
  alliedRows: ALL,
  amber: true,
  cert: 1,
  glow: false,
  compact: null,
};

const HITS = MATCH.sample.hits.length;
const SITE_LEN = SAMPLE.siteText.length;

/** Fix landing times in 05-fix, one per tracked change, in FIX_ORDER. */
export const FIX_TIMES = [1.2, 5.6, 9.0, 10.8, 13.2, 15.0];

export function direct(scene: SceneId, t: number): WsState | null {
  switch (scene) {
    case "03-read":
      return {
        ...COMPLETE,
        stage: "read",
        spotlight: t >= 9.0 ? null : ["left", "middle"],
        clauseIn: Math.min(1, Math.max(0, (t - 0.4) / 0.35)),
        siteChars: Math.floor(Math.min(1, Math.max(0, (t - 1.2) / 2.2)) * SITE_LEN),
        parse: at(t, [0.9, 1.1, 1.3, 1.5]),
        chips: at(t, [3.5, 3.8, 4.1, 4.4]),
        hits: at(
          t,
          Array.from({ length: HITS }, (_, i) => 4.7 + i * 0.3),
        ),
        pulseHit: t >= 7.6 && t < 12.0 ? "IS 13920" : null,
        editionChip: Math.min(1, Math.max(0, (t - 9.0) / 0.3)),
        compact: false,
        underline: 0,
        barsMs: 0,
        line: 0,
        red: 0,
        showAdmitted: false,
        showBelow: false,
        showGaps: false,
        hatch: 0,
        worst: 0,
      };
    case "04-hero":
      return {
        ...COMPLETE,
        stage: "supplier",
        spotlight: null,
        compact: false,
        underline: Math.min(1, Math.max(0, (t - 0.5) / 0.6)),
        barsMs: Math.max(0, (t - 0.2) * 1000),
        showAdmitted: t >= 4.6,
        line: Math.min(1, Math.max(0, (t - 8.0) / 0.6)),
        red: at(t, [11.0, 11.35, 11.7, 12.05, 12.4]),
        showBelow: t >= 11.0,
        showGaps: t >= 13.0,
        hatch: Math.min(1, Math.max(0, (t - 14.2) / 0.4)),
        worst: Math.min(1, Math.max(0, (t - 16.0) / 1.0)),
      };
    case "05-fix":
      return {
        ...COMPLETE,
        stage: "supplier",
        spotlight: null,
        compact: true,
        worst: t < 5.2 ? 1 : 0,
        applied: FIX_ORDER.filter((_, i) => t >= FIX_TIMES[i]),
        clean: t >= 17.5,
      };
    case "06-allied":
      return {
        ...COMPLETE,
        stage: "allied",
        spotlight: null,
        compact: true,
        applied: [...FIX_ORDER],
        clean: true,
        alliedRows: at(
          t,
          Array.from({ length: 16 }, (_, i) => 0.3 + i * 0.15),
        ),
        amber: t >= 2.0,
        cert: Math.min(1, Math.max(0, (t - 4.8) / 0.5)),
        glow: t >= 7.6,
      };
    default:
      return null;
  }
}
