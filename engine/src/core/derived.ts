// The files the engine derived at build time, typed for the web app.
// Regenerate with `pnpm engine build`. Never edit them by hand.
import statsJson from "../../../data/derived/stats.json";
import matchJson from "../../../data/derived/match.json";
import analysisJson from "../../../data/derived/analysis.json";
import alliedJson from "../../../data/derived/allied.json";
import type { AlliedRow, ClauseAnalysis, MatchFile, StoryStats } from "../types";

export const STATS = statsJson as StoryStats;
export const MATCH = matchJson as MatchFile;
export const ANALYSIS = analysisJson as ClauseAnalysis;
export const ALLIED = alliedJson as AlliedRow[];
