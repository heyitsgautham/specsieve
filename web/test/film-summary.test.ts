// filmSummary is what window.__story.summary() reports in film mode, and the recorder checks the
// voice lines against it. Each scene must report a number only once the view shows it.
import { describe, expect, it } from "vitest";
import { BUILT_AT } from "../components/film/Built";
import { FIX_AT, STEPS } from "../components/film/FixPass";
import { HERO } from "../components/film/Hero";
import { LICENCE_AT } from "../components/film/Licence";
import { READ_AT } from "../components/film/ReadSite";
import { filmSummary } from "../components/film/summary";
import { CHIP_AT } from "../components/film/World3D";

describe("filmSummary", () => {
  it("shows the city chip in the 3D world only once it lands", () => {
    expect(filmSummary("01-world", CHIP_AT - 0.01)).toEqual({});
    expect(filmSummary("01-world", CHIP_AT)).toEqual({ city: "Chennai", zone: "III", z: 0.16 });
  });

  it("names the cited edition through the whole of scene 02", () => {
    expect(filmSummary("02-today", 0)).toEqual({ citedEdition: 1985 });
  });

  it("pins the city, then draws the elongation rule, in the read scene", () => {
    expect(filmSummary("03-read", READ_AT.pin - 0.1)).toEqual({});
    expect(filmSummary("03-read", READ_AT.pin)).toEqual({ city: "Chennai", zone: "III" });
    expect(filmSummary("03-read", READ_AT.rule)).toEqual({ city: "Chennai", zone: "III", elongationMin: 14.5 });
  });

  it("walks the hero scene from 11 grades to 8 admitted, 5 short and Fe 700 at 10 %", () => {
    expect(filmSummary("04-hero", 0)).toEqual({ gradesInStandard: 11 });
    expect(filmSummary("04-hero", 5)).toEqual({ gradesInStandard: 11, admittedBefore: 8 });
    expect(filmSummary("04-hero", 9)).toEqual({ admittedBefore: 8, elongationMin: 14.5 });
    expect(filmSummary("04-hero", HERO.short)).toMatchObject({ belowElongation: 5 });
    expect(filmSummary("04-hero", HERO.worst)).toEqual({
      admittedBefore: 8,
      elongationMin: 14.5,
      belowElongation: 5,
      worstGrade: "Fe 700",
      worstElongation: 10,
    });
  });

  it("reports one grade left after the grade fix and no gaps after the last one", () => {
    const start = filmSummary("05-fix", 0);
    expect(start).toEqual({ elongationMin: 14.5, currentEdition: 2008, admittedBefore: 8, gapsBefore: 6 });
    const afterGrade = filmSummary("05-fix", FIX_AT[1] + 0.6);
    expect(afterGrade).toMatchObject({ admittedAfter: 1, fixedGrade: "Fe 500D" });
    expect(afterGrade.gapsAfter).toBeUndefined();
    expect(filmSummary("05-fix", FIX_AT[5] + 0.6)).toMatchObject({ admittedAfter: 1, gapsAfter: 0, qcoYear: 2024 });
  });

  it("counts down one gap per fix in the steps the fix pass rolls through", () => {
    expect(STEPS.map((s) => s.gaps)).toEqual([5, 4, 3, 2, 1, 0]);
    expect(STEPS.map((s) => s.admitted)).toEqual([8, 1, 1, 1, 1, 1]);
  });

  it("brings in the newer editions, the bundle and the order in the licence scene", () => {
    expect(filmSummary("06-allied", LICENCE_AT.count - 0.1)).toEqual({});
    expect(filmSummary("06-allied", LICENCE_AT.bundle)).toEqual({ newerEditions: 2, fixedGrade: "Fe 500D" });
    expect(filmSummary("06-allied", LICENCE_AT.order)).toMatchObject({ qcoYear: 2024, qcoName: "Steel and Steel Products (Quality Control) Order, 2024" });
  });

  it("counts the 66 Table 3 values once the last tick lands, then the two source cards", () => {
    expect(BUILT_AT.counted).toBeCloseTo(5.4);
    expect(filmSummary("07-built", BUILT_AT.counted - 0.1)).toEqual({});
    expect(filmSummary("07-built", BUILT_AT.counted)).toEqual({ tableValuesTested: 66 });
    expect(filmSummary("07-built", BUILT_AT.cardB)).toMatchObject({ elongationMin: 14.5, tsYsRange: [1.15, 1.25], qcoSo: "S.O. 3716(E)" });
  });

  it("reports nothing for the end card", () => {
    expect(filmSummary("08-end", 3)).toEqual({});
  });
});
