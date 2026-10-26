// The schemas derived.ts parses data/derived through before the web app renders a number from it.
import { describe, expect, it } from "vitest";
import statsJson from "../../data/derived/stats.json";
import matchJson from "../../data/derived/match.json";
import analysisJson from "../../data/derived/analysis.json";
import alliedJson from "../../data/derived/allied.json";
import { ALLIED, ANALYSIS, MATCH, STATS } from "../src/core/derived";
import { alliedFile, clauseAnalysis, matchFile, storyStats } from "../src/core/derived-schemas";
import { parseDataFile } from "../src/core/schemas";

const copy = <T>(v: T): T => structuredClone(v);

describe("the committed derived files", () => {
  it("parse unchanged, keys and order included", () => {
    expect(JSON.stringify(STATS)).toBe(JSON.stringify(statsJson));
    expect(JSON.stringify(MATCH)).toBe(JSON.stringify(matchJson));
    expect(JSON.stringify(ANALYSIS)).toBe(JSON.stringify(analysisJson));
    expect(JSON.stringify(ALLIED)).toBe(JSON.stringify(alliedJson));
  });
});

describe("stats.json", () => {
  it("fails on a number the story needs but the file lacks", () => {
    const stale = copy(statsJson) as Record<string, unknown>;
    delete stale.gapsAfter;
    expect(() => parseDataFile(storyStats, stale, "derived/stats.json")).toThrow(/^data check failed: derived\/stats\.json gapsAfter: /);
  });

  it("fails on a field the types no longer hold", () => {
    expect(() => parseDataFile(storyStats, { ...statsJson, gapsMiddle: 3 }, "derived/stats.json")).toThrow(/Unrecognized key: "gapsMiddle"/);
  });

  it("fails on a fractional count or a grade Table 3 does not hold", () => {
    expect(() => parseDataFile(storyStats, { ...statsJson, admittedBefore: 7.5 }, "derived/stats.json")).toThrow(/admittedBefore: /);
    expect(() => parseDataFile(storyStats, { ...statsJson, worstGrade: "Fe 800" }, "derived/stats.json")).toThrow(/worstGrade: /);
  });
});

describe("match.json", () => {
  it("fails on a similarity a cosine cannot reach", () => {
    const bad = copy(matchJson);
    bad.sample.hits[0].similarity = 1.2;
    expect(() => parseDataFile(matchFile, bad, "derived/match.json")).toThrow(/sample\.hits\[0\]\.similarity: /);
  });

  it("fails on a hit reached by a route the walk never takes", () => {
    const bad = copy(matchJson);
    bad.sample.hits[2].via = "guess";
    expect(() => parseDataFile(matchFile, bad, "derived/match.json")).toThrow(/sample\.hits\[2\]\.via: /);
  });
});

describe("analysis.json and allied.json", () => {
  it("fails on a span that ends before it starts", () => {
    const bad = copy(analysisJson);
    bad.spans[0].end = bad.spans[0].start - 1;
    expect(() => parseDataFile(clauseAnalysis, bad, "derived/analysis.json")).toThrow(/spans\[0\]: a span must not end before it starts/);
  });

  it("fails on a size range with one end", () => {
    expect(() => parseDataFile(clauseAnalysis, { ...analysisJson, sizeMm: [8] }, "derived/analysis.json")).toThrow(/sizeMm/);
  });

  it("fails on an allied row outside the four groups", () => {
    const bad = copy(alliedJson);
    bad[3].group = "near-miss";
    expect(() => parseDataFile(alliedFile, bad, "derived/allied.json")).toThrow(/^data check failed: derived\/allied\.json \[3\]\.group: /);
  });
});
