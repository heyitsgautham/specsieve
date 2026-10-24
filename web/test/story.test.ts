import { describe, expect, it } from "vitest";
import { STATS } from "../lib/engine";
import { summary } from "../lib/story";

// summary() is what the recorder checks against the numbers on screen, so each case pins
// which story numbers a scene has revealed by a given second.
describe("summary", () => {
  it("reports nothing for the app view or an unknown moment", () => {
    expect(summary("app", 5)).toEqual({});
    expect(summary("08-end", 5)).toEqual({});
  });

  it("names the site in 01-world after the first second", () => {
    expect(summary("01-world", 0.5)).toEqual({});
    expect(summary("01-world", 1)).toEqual({ city: "Chennai", zone: "III", z: 0.16 });
  });

  it("reports only the cited edition in 02-today", () => {
    expect(summary("02-today", 0)).toEqual({ citedEdition: 1985 });
  });

  it("adds the current edition in 03-read once the edition chip shows", () => {
    expect(summary("03-read", 1)).toEqual({ zone: "III", z: 0.16 });
    expect(summary("03-read", 10)).toEqual({ citedEdition: 1985, currentEdition: 2008, amendmentCount: 4, zone: "III", z: 0.16 });
  });

  it("builds up the supplier's view through 04-hero", () => {
    expect(summary("04-hero", 1)).toEqual({});
    expect(summary("04-hero", 11.0)).toEqual({ admittedBefore: 8, elongationMin: 14.5, belowElongation: 1 });
    expect(summary("04-hero", 30)).toEqual({
      admittedBefore: 8,
      elongationMin: 14.5,
      belowElongation: 5,
      gapsBefore: 6,
      notPermittedGrades: 3,
      worstGrade: "Fe 700",
      worstElongation: 10,
    });
  });

  it("follows the fixes as they land in 05-fix", () => {
    expect(summary("05-fix", 0)).toEqual({ admittedBefore: 8, gapsBefore: 6, admittedAfter: 8, gapsAfter: 6 });
    expect(summary("05-fix", 30)).toEqual({
      admittedBefore: 8,
      gapsBefore: 6,
      admittedAfter: 1,
      gapsAfter: 0,
      fixedGrade: "Fe 500D",
      tsYsRange: [1.15, 1.25],
      overstrengthCap: 600,
      agtMin: 5,
    });
  });

  it("reveals newer editions, then the certification order, in 06-allied", () => {
    expect(summary("06-allied", 0)).toEqual({});
    expect(summary("06-allied", 3)).toEqual({ newerEditions: 2 });
    expect(summary("06-allied", 10)).toEqual({ newerEditions: 2, qcoSo: STATS.qcoSo, qcoYear: 2024, qcoName: STATS.qcoName });
  });

  it("closes 07-built on the tested table values and the order", () => {
    expect(summary("07-built", 0)).toEqual({ tableValuesTested: 66, qcoSo: "S.O. 3716(E)" });
  });
});
