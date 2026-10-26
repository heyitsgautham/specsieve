// The boundary checks on the typed data files, and the lookups that fail loudly on a bad id.
import { describe, expect, it } from "vitest";
import { CATALOGUE, CITIES, QCO, SAMPLE, TABLE3, USE_CODE, USE_LABELS, findStandard, gradeRow, rule, standard } from "../src/core";
import { GRADES, type Grade, type RuleId } from "../src/types";

describe("Table 3", () => {
  it("holds one row per grade, in the order GRADES lists them", () => {
    expect(TABLE3.map((r) => r.grade)).toEqual([...GRADES]);
  });

  it("raises the proof stress floor or keeps it level from one row to the next", () => {
    for (let i = 1; i < TABLE3.length; i++) expect(TABLE3[i].proofStressMin).toBeGreaterThanOrEqual(TABLE3[i - 1].proofStressMin);
  });

  it("throws on a grade it does not hold", () => {
    expect(() => gradeRow("Fe 250" as Grade)).toThrow("data check failed: no Table 3 row for Fe 250");
  });
});

describe("use code rules", () => {
  it("loads the five IS 13920 rules the checks use", () => {
    expect(USE_CODE.rules.map((r) => r.id).sort()).toEqual(["elongation-min", "grade-list", "overstrength-cap", "ts-ys-max", "ts-ys-min"]);
  });

  it("makes IS 13920 mandatory in zones III to V and optional in zone II", () => {
    expect(USE_CODE.scope.mandatoryZones).toEqual(["III", "IV", "V"]);
    expect(USE_CODE.scope.optionalZones).toEqual(["II"]);
  });

  it("throws on a rule id it does not hold", () => {
    expect(() => rule("no-such-rule" as RuleId)).toThrow("data check failed: no rule no-such-rule");
  });
});

describe("catalogue", () => {
  it("holds each standard once", () => {
    const ids = CATALOGUE.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("cites a source with a checked-on date for every standard", () => {
    for (const s of CATALOGUE) {
      expect(s.source.url, s.id).toMatch(/^https:\/\//);
      expect(s.source.checkedOn, s.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("finds a standard by id, Part number included", () => {
    expect(standard("IS 1608 (Part 1)").id).toBe("IS 1608 (Part 1)");
  });

  it("throws on a standard it does not hold", () => {
    expect(() => standard("IS 99999")).toThrow("data check failed: no catalogue record for IS 99999");
  });

  it("answers undefined from findStandard for a standard it does not hold", () => {
    expect(findStandard("IS 2062")).toBeUndefined();
    expect(findStandard("IS 1786")?.year).toBe(2008);
  });
});

describe("cities, use labels, the order and the sample", () => {
  it("gives every city a zone factor between 0.10 and 0.36", () => {
    for (const c of CITIES) {
      expect(c.z, c.city).toBeGreaterThanOrEqual(0.1);
      expect(c.z, c.city).toBeLessThanOrEqual(0.36);
    }
  });

  it("never lists one city name under two cities", () => {
    const names = CITIES.flatMap((c) => c.names.map((n) => n.toLowerCase()));
    expect(new Set(names).size).toBe(names.length);
  });

  it("marks school, hospital, housing and office as RC buildings and nothing else", () => {
    expect(USE_LABELS.filter((u) => u.rcBuilding).map((u) => u.id)).toEqual(["school", "hospital", "housing", "office"]);
  });

  it("reads the steel QCO's S.O. number", () => {
    expect(QCO.soNumber).toBe("S.O. 3716(E)");
  });

  it("flags the sample as a sample, with Hindi site text", () => {
    expect(SAMPLE.isSample).toBe(true);
    expect(SAMPLE.siteLang).toBe("hi");
  });
});
