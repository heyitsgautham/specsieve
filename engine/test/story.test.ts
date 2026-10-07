// Pins the hero numbers the video, deck and README say, and checks that stats.json on disk
// matches a fresh derive, with floats compared within a tolerance, never byte for byte.
import { describe, expect, it } from "vitest";
import stats from "../../data/derived/stats.json";
import allied from "../../data/derived/allied.json";
import { readMatch, story } from "../src/node/story";

describe("hero numbers in stats.json", () => {
  it.each([
    ["gradesInStandard", 11],
    ["admittedBefore", 8],
    ["admittedAfter", 1],
    ["belowElongation", 5],
    ["elongationMin", 14.5],
    ["notPermittedGrades", 3],
    ["worstGrade", "Fe 700"],
    ["lowestElongationAdmitted", 10],
    ["fixedGrade", "Fe 500D"],
    ["lowestTsYsAdmitted", 1.06],
    ["fe500dTsYs", 1.1],
    ["tsYsRange", [1.15, 1.25]],
    ["overstrengthCap", 600],
    ["agtMin", 5],
    ["gapsBefore", 6],
    ["gapsAfter", 0],
    ["citedEdition", 1985],
    ["currentEdition", 2008],
    ["amendmentCount", 4],
    ["zone", "III"],
    ["z", 0.16],
    ["newerEditions", 2],
    ["qcoSo", "S.O. 3716(E)"],
    ["qcoYear", 2024],
    ["city", "Chennai"],
    ["siteUse", "school building"],
  ] as const)("%s is %j", (key, value) => {
    expect(stats[key]).toEqual(value);
  });

  it("flags IS 1599 and IS 1608 (Part 1) as cited in older editions", () => {
    expect(allied.filter((r) => r.newer).map((r) => [r.id, r.citedYear, r.latestYear])).toEqual([
      ["IS 1599", 2012, 2023],
      ["IS 1608 (Part 1)", 2018, 2022],
    ]);
  });
});

describe("stats.json is current", () => {
  it("matches a fresh derive from match.json", () => {
    const fresh = story(readMatch()).stats as unknown as Record<string, unknown>;
    const disk = stats as unknown as Record<string, unknown>;
    expect(Object.keys(fresh).sort()).toEqual(Object.keys(disk).sort());
    for (const [k, v] of Object.entries(fresh)) {
      if (typeof v === "number") expect(disk[k], k).toBeCloseTo(v, 6);
      else expect(disk[k], k).toEqual(v);
    }
  });
});
