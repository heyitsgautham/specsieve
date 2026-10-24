import { describe, expect, it } from "vitest";
import { AFTER, BEFORE, FIX_ORDER, STATS, USE_CODE_APPLIES, counts, pct, sim, solveSample } from "../lib/engine";

describe("solveSample", () => {
  it("returns the same result object for the same set of fixes", () => {
    expect(solveSample(["fix-grade"])).toBe(solveSample(["fix-grade"]));
  });

  it("starts from the clause as written and ends with every fix applied", () => {
    expect(BEFORE).toBe(solveSample([]));
    expect(AFTER).toBe(solveSample([...FIX_ORDER]));
  });
});

describe("counts", () => {
  it("matches the story numbers the engine derived, before and after the fix pass", () => {
    expect(counts(BEFORE)).toEqual({
      admitted: STATS.admittedBefore,
      below: STATS.belowElongation,
      notPermitted: STATS.notPermittedGrades,
      gaps: STATS.gapsBefore,
    });
    expect(counts(AFTER)).toEqual({ admitted: STATS.admittedAfter, below: 0, notPermitted: 0, gaps: STATS.gapsAfter });
  });
});

describe("USE_CODE_APPLIES", () => {
  it("is true for the sample site, a school in a seismic zone", () => {
    expect(USE_CODE_APPLIES).toBe(true);
  });
});

describe("number formats", () => {
  it("shows a similarity as a two-place number, never a percentage", () => {
    expect(sim(0.7249)).toBe("0.72");
    expect(sim(1)).toBe("1.00");
  });

  it("shows a percentage with one decimal and a non-breaking space before the sign", () => {
    expect(pct(14.5)).toBe("14.5 %");
    expect(pct(10)).toBe("10.0 %");
  });
});

describe("MODEL_NAME", () => {
  it("drops the publisher from the model ID the engine recorded", async () => {
    const { MODEL_NAME } = await import("../lib/model");
    expect(MODEL_NAME).toBe("paraphrase-multilingual-MiniLM-L12-v2");
  });
});
