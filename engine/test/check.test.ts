// checkClause, the clause check behind POST /api/check and `pnpm engine check`.
import { describe, expect, it } from "vitest";
import { SAMPLE, checkClause, type CheckResult } from "../src/core";

const ok = (r: ReturnType<typeof checkClause>): CheckResult => {
  if ("error" in r) throw new Error(`expected a result, got ${r.error}: ${r.message}`);
  return r;
};
const chennaiSchool = { city: "Chennai", use: "school" };

describe("checkClause on the sample", () => {
  it("finds what the workspace shows: 8 grades, Fe 700 worst, 6 gaps, 6 fixes", () => {
    const r = ok(checkClause({ clauseText: SAMPLE.clauseText, site: chennaiSchool }));
    expect(r.admitted).toHaveLength(8);
    expect(r.worstCase?.grade).toBe("Fe 700");
    expect(r.gaps.map((g) => g.id)).toEqual(["edition", "grade", "ratio", "overstrength", "agt-test", "certification"]);
    expect(r.fixes).toHaveLength(6);
    expect(r.site).toMatchObject({ city: "Chennai", zone: "III", z: 0.16, use: "school", useCodeApplies: true });
  });

  it("applies fixes in the solver's order whatever order they come in", () => {
    const r = ok(checkClause({ clauseText: SAMPLE.clauseText, site: chennaiSchool, applied: ["fix-certification", "fix-edition"] }));
    expect(r.applied).toEqual(["fix-edition", "fix-certification"]);
    expect(r.gaps.map((g) => g.id)).toEqual(["grade", "ratio", "overstrength", "agt-test"]);
  });

  it("reads a Hindi or an old English city name", () => {
    expect(ok(checkClause({ clauseText: SAMPLE.clauseText, site: { city: "चेन्नई" } })).site.city).toBe("Chennai");
    expect(ok(checkClause({ clauseText: SAMPLE.clauseText, site: { city: "Madras" } })).site.city).toBe("Chennai");
  });
});

describe("checkClause and the use code", () => {
  it("runs no IS 13920 checks for a warehouse, which is not an RC building", () => {
    const r = ok(checkClause({ clauseText: SAMPLE.clauseText, site: { city: "Chennai", use: "warehouse" } }));
    expect(r.site.useCodeApplies).toBe(false);
    expect(r.checks).toEqual([]);
    expect(r.gaps.map((g) => g.id)).toEqual(["edition", "agt-test", "certification"]);
  });

  it("runs none in Zone II, where the code is optional, or with no site at all", () => {
    expect(ok(checkClause({ clauseText: SAMPLE.clauseText, site: { zone: "II", use: "school" } })).site).toMatchObject({
      zone: "II",
      city: null,
      useCodeApplies: false,
    });
    expect(ok(checkClause({ clauseText: SAMPLE.clauseText })).site).toMatchObject({ zone: null, use: null, useCodeApplies: false, codes: [] });
  });

  it("checks a clause citing a standard outside the catalogue, with no edition gap", () => {
    const r = ok(checkClause({ clauseText: "TMT bars, Fe 500D, conforming to IS 2062:2011.", site: { zone: "IV", use: "hospital" } }));
    expect(r.clause.cited).toEqual({ id: "IS 2062", year: 2011, inCatalogue: false, currentYear: null });
    expect(r.admitted).toEqual(["Fe 500D"]);
    expect(r.gaps.map((g) => g.id)).not.toContain("edition");
  });
});

describe("checkClause refuses", () => {
  it("text with no grade and no cited standard", () => {
    expect(checkClause({ clauseText: "Office chairs with armrests, 50 numbers." })).toMatchObject({ status: 422, error: "not_a_steel_clause" });
  });

  it("a town the zone table lacks", () => {
    expect(checkClause({ clauseText: SAMPLE.clauseText, site: { city: "Atlantis" } })).toMatchObject({ status: 422, error: "unknown_city" });
  });

  it("a fix the clause does not have, naming the ones it has", () => {
    const r = checkClause({ clauseText: "TMT bars, Fe 500D, conforming to IS 1786:2008.", applied: ["fix-edition"] });
    expect(r).toMatchObject({ status: 422, error: "fix_not_available" });
    expect("error" in r && r.message).toMatch(/^This clause has no fix-edition\. Its fixes are fix-grade, fix-ratio, /);
  });
});
