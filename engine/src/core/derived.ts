// The files the engine derived at build time, typed for the web app and parsed at load, so a file
// that no longer matches the types fails here rather than on screen.
// Regenerate with `pnpm engine build`. Never edit them by hand.
import statsJson from "../../../data/derived/stats.json";
import matchJson from "../../../data/derived/match.json";
import analysisJson from "../../../data/derived/analysis.json";
import alliedJson from "../../../data/derived/allied.json";
import type { AlliedRow, ClauseAnalysis, MatchFile, StoryStats } from "../types";
import { alliedFile, clauseAnalysis, matchFile, storyStats } from "./derived-schemas";
import { parseDataFile } from "./schemas";

export const STATS: StoryStats = parseDataFile(storyStats, statsJson, "derived/stats.json");
export const MATCH: MatchFile = parseDataFile(matchFile, matchJson, "derived/match.json");
export const ANALYSIS: ClauseAnalysis = parseDataFile(clauseAnalysis, analysisJson, "derived/analysis.json");
export const ALLIED: AlliedRow[] = parseDataFile(alliedFile, alliedJson, "derived/allied.json");
