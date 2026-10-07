// The web app's view of the engine. Every number on screen comes through here,
// from the live solver or from the files the engine derived at build time.
import { FIX_ORDER, SAMPLE, USE_LABELS, solve, walk, type SolveResult } from "@specsieve/engine/core";
import { ALLIED, ANALYSIS, MATCH, STATS } from "@specsieve/engine/derived";

export { ALLIED, ANALYSIS, MATCH, STATS, SAMPLE, FIX_ORDER };

const use = USE_LABELS.find((u) => u.id === ANALYSIS.site.useId) ?? null;
export const USE_CODE_APPLIES = walk(ANALYSIS.site.zone, use).some((e) => e.role === "use-code");

const cache = new Map<string, SolveResult>();
export function solveSample(applied: readonly string[]): SolveResult {
  const key = applied.join(",");
  let s = cache.get(key);
  if (!s) {
    s = solve(applied, { clauseText: SAMPLE.clauseText, useCodeApplies: USE_CODE_APPLIES });
    cache.set(key, s);
  }
  return s;
}

export const BEFORE = solveSample([]);
export const AFTER = solveSample([...FIX_ORDER]);

export function counts(s: SolveResult) {
  const fails = (rule: string) => s.admitted.filter((g) => s.checks.some((c) => c.grade === g && c.ruleId === rule && c.status === "fails")).length;
  return { admitted: s.admitted.length, below: fails("elongation-min"), notPermitted: fails("grade-list"), gaps: s.gaps.length };
}

/** "0.72", the cosine score as a plain number, never as a percentage or a confidence. */
export const sim = (v: number) => v.toFixed(2);
export const pct = (v: number) => `${v.toFixed(1)}\u00a0%`;
