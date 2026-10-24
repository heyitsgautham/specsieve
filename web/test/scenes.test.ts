import { describe, expect, it } from "vitest";
import { COMPLETE, FIX_TIMES, SCENES, direct, isScene } from "../lib/scenes";
import { FIX_ORDER } from "../lib/engine";

describe("isScene", () => {
  it("accepts the film's scene IDs and nothing else", () => {
    for (const s of SCENES) expect(isScene(s)).toBe(true);
    expect(isScene("09-credits")).toBe(false);
    expect(isScene(4)).toBe(false);
    expect(isScene(undefined)).toBe(false);
  });
});

describe("direct", () => {
  it("leaves the scenes without a workspace to their own components", () => {
    for (const s of ["01-world", "02-today", "07-built", "08-end"] as const) expect(direct(s, 3)).toBeNull();
  });

  it("starts 03-read with an empty workspace and the left two panes lit", () => {
    const s = direct("03-read", 0)!;
    expect(s.stage).toBe("read");
    expect(s.spotlight).toEqual(["left", "middle"]);
    expect([s.clauseIn, s.siteChars, s.parse, s.chips, s.hits, s.editionChip]).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it("finishes 03-read with every reading revealed and every pane lit", () => {
    const s = direct("03-read", 20)!;
    expect(s.spotlight).toBeNull();
    expect(s.clauseIn).toBe(1);
    expect(s.parse).toBe(4);
    expect(s.chips).toBe(4);
    expect(s.editionChip).toBe(1);
    expect(s.pulseHit).toBeNull();
  });

  it("pulses IS 13920 in the middle of 03-read", () => {
    expect(direct("03-read", 8)!.pulseHit).toBe("IS 13920");
  });

  it("reveals the supplier's view of 04-hero in order", () => {
    const early = direct("04-hero", 1)!;
    expect([early.showAdmitted, early.showBelow, early.showGaps, early.worst]).toEqual([false, false, false, 0]);
    const late = direct("04-hero", 30)!;
    expect([late.showAdmitted, late.showBelow, late.showGaps]).toEqual([true, true, true]);
    expect([late.line, late.hatch, late.worst, late.red]).toEqual([1, 1, 1, 5]);
  });

  it("lands one fix at each of the FIX_TIMES in 05-fix, then cleans the clause", () => {
    expect(FIX_TIMES).toHaveLength(FIX_ORDER.length);
    expect(direct("05-fix", 0)!.applied).toEqual([]);
    FIX_TIMES.forEach((t, i) => expect(direct("05-fix", t)!.applied).toEqual(FIX_ORDER.slice(0, i + 1)));
    expect(direct("05-fix", 17)!.clean).toBe(false);
    expect(direct("05-fix", 17.5)!.clean).toBe(true);
  });

  it("shows 06-allied with every fix applied and the rows arriving over time", () => {
    const s = direct("06-allied", 0)!;
    expect(s.applied).toEqual([...FIX_ORDER]);
    expect([s.alliedRows, s.amber, s.cert, s.glow]).toEqual([0, false, 0, false]);
    const end = direct("06-allied", 10)!;
    expect([end.alliedRows, end.amber, end.cert, end.glow]).toEqual([16, true, 1, true]);
  });

  it("keeps COMPLETE as every reveal finished, for the app outside film mode", () => {
    expect(COMPLETE.spotlight).toBeNull();
    expect(COMPLETE.applied).toEqual([]);
    expect([COMPLETE.showAdmitted, COMPLETE.showBelow, COMPLETE.showGaps]).toEqual([true, true, true]);
  });
});
