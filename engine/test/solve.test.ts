import { describe, expect, it } from "vitest";
import { FIX_ORDER, SAMPLE, admittedBy, buildFixes, checkGrade, chooseGrade, gradeRow, solve, walk } from "../src/core";
import type { ClauseRequirements } from "../src/types";

const input = { clauseText: SAMPLE.clauseText, useCodeApplies: true };
const NONE: ClauseRequirements = {
  grade: { base: "Fe 500", orHigher: true },
  citedYear: 1985,
  tsYsRange: null,
  proofStressCap: null,
  agtTested: null,
  standardMark: false,
};

describe("admitted set", () => {
  it("'Fe 500 or higher' admits the eight grades from Fe 500 up", () => {
    expect(admittedBy("Fe 500", true)).toEqual(["Fe 500", "Fe 500D", "Fe 500S", "Fe 550", "Fe 550D", "Fe 600", "Fe 650", "Fe 700"]);
  });
  it("a named grade admits only itself", () => {
    expect(admittedBy("Fe 500D", false)).toEqual(["Fe 500D"]);
  });
});

describe("checks against IS 13920 cl 5.3", () => {
  it("Fe 550D sits exactly on 14.5 percent, and 'at least' means it passes", () => {
    expect(checkGrade(gradeRow("Fe 550D"), "elongation-min", NONE).status).toBe("meets");
  });
  it("Fe 500S's ratio of at least 1.25 has no upper bound, so the cap is not guaranteed", () => {
    expect(checkGrade(gradeRow("Fe 500S"), "ts-ys-max", NONE).status).toBe("not-guaranteed");
  });
  it("Fe 500S's maximum proof stress of 650 breaks the 20 percent overstrength cap of 600", () => {
    const c = checkGrade(gradeRow("Fe 500S"), "overstrength-cap", NONE);
    expect(c.status).toBe("fails");
    expect(c.required).toBe("<= 600 N/mm2");
  });
  it("Fe 600, 650 and 700 are grades IS 13920 does not permit", () => {
    for (const g of ["Fe 600", "Fe 650", "Fe 700"] as const) expect(checkGrade(gradeRow(g), "grade-list", NONE).status).toBe("fails");
  });
  it("a clause range lifts Fe 500D's ratio floor from 1.10 to 1.15", () => {
    const c = checkGrade(gradeRow("Fe 500D"), "ts-ys-min", { ...NONE, tsYsRange: [1.15, 1.25] });
    expect(c.status).toBe("meets");
    expect(c.guaranteed).toBe(1.15);
  });
});

describe("the fix pass", () => {
  it("names Fe 500D, keeping the design strength and avoiding Fe 500S's ratio on the cap", () => {
    expect(chooseGrade("Fe 500")).toBe("Fe 500D");
  });

  it("builds six fixes in the order the gaps close", () => {
    expect(buildFixes(SAMPLE.clauseText).fixes.map((f) => f.id)).toEqual([...FIX_ORDER]);
  });

  it("closes one gap per fix, from 6 to 0", () => {
    const counts = FIX_ORDER.map((_, i) => solve(FIX_ORDER.slice(0, i), input).gaps.length);
    counts.push(solve([...FIX_ORDER], input).gaps.length);
    expect(counts).toEqual([6, 5, 4, 3, 2, 1, 0]);
  });

  it("gives the same clause whatever order the fixes land in", () => {
    const forward = solve([...FIX_ORDER], input).clauseText;
    const backward = solve([...FIX_ORDER].reverse(), input).clauseText;
    expect(backward).toBe(forward);
  });

  it("writes the exported clause", () => {
    expect(solve([...FIX_ORDER], input).clauseText).toBe(
      "4.2 Reinforcement steel. High strength deformed steel bars, grade Fe 500D, 8 mm to 25 mm dia, conforming to IS 1786:2008 with Amendments 1 to 4. " +
        "Each bundle shall bear the BIS Standard Mark under a valid licence whose scope covers grade Fe 500D, as the Steel and Steel Products (Quality Control) Order, 2024 requires. " +
        "Ratio of tensile strength to actual 0.2 percent proof stress from 1.15 to 1.25, as IS 13920:2016 clause 5.3.1 with Amendment 2 requires. " +
        "Actual 0.2 percent proof stress not more than 600 N/mm2, as IS 13920:2016 clause 5.3.2 requires. " +
        "Total elongation at maximum force at least 5 percent, to be tested.",
    );
  });

  it("reads as a whole sentence after every fix, in order", () => {
    for (let i = 1; i <= FIX_ORDER.length; i++) {
      const text = solve(FIX_ORDER.slice(0, i), input).clauseText;
      expect(text).toMatch(/\.$/);
      expect(text).not.toMatch(/\.\s*[.,]|\s{2}/);
    }
  });

  it("re-reads its own output, so the fixed clause admits one grade that meets every check", () => {
    const s = solve([...FIX_ORDER], input);
    expect(s.admitted).toEqual(["Fe 500D"]);
    expect(s.checks.every((c) => c.status === "meets")).toBe(true);
    expect(s.worstCase).toBeNull();
  });

  it("keeps the struck text and the inserted text as tracked changes", () => {
    const s = solve(["fix-grade"], input);
    expect(s.segments.filter((x) => x.kind === "del").map((x) => x.text)).toEqual(["TMT bars, Fe 500 grade or higher"]);
    expect(s.segments.filter((x) => x.kind === "ins").map((x) => x.text)).toEqual(["High strength deformed steel bars, grade Fe 500D"]);
  });
});

describe("worst case", () => {
  it("is Fe 700, tied on three failed checks with Fe 600 and 650 and broken by the higher grade", () => {
    const w = solve([], input).worstCase!;
    expect(w.grade).toBe("Fe 700");
    expect(w.elongation).toBe(10);
    expect(w.failed).toEqual(["elongation-min", "grade-list", "ts-ys-min"]);
  });
});

describe("site walk", () => {
  it("brings in IS 13920 for an RC school in Zone III, and IS 456 through its citations", () => {
    const edges = walk("III", { id: "school", label: "school building", rcBuilding: true });
    expect(edges.map((e) => [e.id, e.role, e.via])).toEqual([
      ["IS 1893 (Part 1)", "zone-code", "zone"],
      ["IS 13920", "use-code", "use-walk"],
      ["IS 456", "concrete-code", "cites"],
    ]);
  });
  it("leaves IS 13920 out in Zone II, where it is optional", () => {
    expect(walk("II", { id: "school", label: "school building", rcBuilding: true }).map((e) => e.id)).toEqual(["IS 1893 (Part 1)"]);
  });
  it("without the use code, the solver runs no IS 13920 checks", () => {
    const s = solve([], { ...input, useCodeApplies: false });
    expect(s.checks).toEqual([]);
    expect(s.gaps.map((g) => g.id)).toEqual(["edition", "agt-test", "certification"]);
  });
});

describe("a clause citing a standard outside the catalogue", () => {
  const other = "TMT bars, Fe 500 grade or higher, 8 mm to 25 mm dia, conforming to IS 2062:2011, of approved make.";

  it("solves without an edition gap, since there is no edition history to compare", () => {
    const s = solve([], { clauseText: other, useCodeApplies: true });
    expect(s.gaps.map((g) => g.id)).toEqual(["grade", "ratio", "overstrength", "agt-test", "certification"]);
    expect(s.admitted).toHaveLength(8);
  });

  it("builds every fix but the edition fix, and applying them all closes every gap", () => {
    const ids = buildFixes(other).fixes.map((f) => f.id);
    expect(ids).toEqual(["fix-grade", "fix-ratio", "fix-overstrength", "fix-agt", "fix-certification"]);
    expect(solve(ids, { clauseText: other, useCodeApplies: true }).gaps).toEqual([]);
  });
});
