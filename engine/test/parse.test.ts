import { describe, expect, it } from "vitest";
import { findCity, parseClause, readRequirements, span } from "../src/core";

const SAMPLE = "4.2 Reinforcement steel. TMT bars, Fe 500 grade or higher, 8 mm to 25 mm dia, conforming to IS 1786:1985, of approved make.";

describe("parseClause", () => {
  const p = parseClause(SAMPLE);

  it("finds the cited standard and its edition", () => {
    expect(p.cited).toEqual({ id: "IS 1786", year: 1985 });
    const s = span(p.spans, "cited")!;
    expect(SAMPLE.slice(s.start, s.end)).toBe("1985");
  });

  it("reads 'Fe 500 grade or higher' as an open-ended grade", () => {
    expect(p.gradePhrase).toEqual({ text: "Fe 500 grade or higher", base: "Fe 500", orHigher: true });
  });

  it("reads the size range and the make phrase", () => {
    expect(p.sizeMm).toEqual([8, 25]);
    expect(p.makePhrase).toBe("of approved make");
    expect(p.productPhrase).toBe("TMT bars");
  });

  it.each([
    ["Fe500 and above", "Fe 500", true],
    ["grade Fe 500D", "Fe 500D", false],
    ["Fe 415 or above", "Fe 415", true],
    ["Fe 550D grade", "Fe 550D", false],
  ])("reads %s", (phrase, base, orHigher) => {
    const g = parseClause(`Steel bars, ${phrase}, conforming to IS 1786:2008.`).gradePhrase;
    expect(g?.base).toBe(base);
    expect(g?.orHigher).toBe(orHigher);
  });

  it("ignores grades that IS 1786 does not define", () => {
    expect(parseClause("Steel, Fe 250 grade, conforming to IS 1786:2008").gradePhrase).toBeNull();
  });

  it("reads Part numbers in a citation", () => {
    expect(parseClause("Tested to IS 1608 (Part 1):2018").cited).toEqual({ id: "IS 1608 (Part 1)", year: 2018 });
  });
});

describe("readRequirements", () => {
  it("finds nothing in the sample clause", () => {
    expect(readRequirements(SAMPLE)).toEqual({ tsYsRange: null, proofStressCap: null, agtTested: null, standardMark: false });
  });

  it("reads the ratio range, the cap, the Agt test and the mark", () => {
    const t =
      "Ratio of tensile strength to actual 0.2 percent proof stress from 1.15 to 1.25. Actual 0.2 percent proof stress not more than 600 N/mm2. Total elongation at maximum force at least 5 percent, to be tested. Each bundle shall bear the BIS Standard Mark under a valid licence.";
    expect(readRequirements(t)).toEqual({ tsYsRange: [1.15, 1.25], proofStressCap: 600, agtTested: 5, standardMark: true });
  });
});

describe("findCity", () => {
  it("finds Chennai from the Hindi site text", () => {
    const f = findCity("चेन्नई में सरकारी स्कूल का नया भवन");
    expect(f?.city.city).toBe("Chennai");
    expect(f?.city.zone).toBe("III");
    expect(f?.city.z).toBe(0.16);
    expect(f?.matchedOn).toBe("चेन्नई");
  });

  it("finds an old English name", () => {
    expect(findCity("New hospital block, Madras")?.city.city).toBe("Chennai");
  });

  it("returns null for a town Annex E does not list here", () => {
    expect(findCity("Panchayat office at Ooty")).toBeNull();
  });
});
