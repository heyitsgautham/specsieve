// The fix pass on clauses other than the sample: what each fix replaces or inserts, when a fix is
// left out, and how applyFixes lays fixes over the text as tracked changes.
import { describe, expect, it } from "vitest";
import { FIX_ORDER, applyFixes, buildFixes, solve } from "../src/core";
import type { Fix } from "../src/types";

const FE415 = "5.1 Steel. TMT bars, Fe 415, 8 mm to 32 mm dia, conforming to IS 1786:1985, of reputed make.";
const NO_MAKE = "Rebars, grade Fe 500, conforming to IS 1786:2008.";

const fix = (id: string, op: Fix["op"], start: number, end: number, text: string): Fix => ({
  id,
  gapId: "grade",
  op,
  at: { start, end },
  text,
  label: id,
  cite: { label: "test", url: "https://example.org", checkedOn: "2026-10-25" },
});

describe("buildFixes", () => {
  it("replaces only the year when the clause cites an old edition", () => {
    const f = buildFixes(FE415).fixes.find((x) => x.id === "fix-edition")!;
    expect(FE415.slice(f.at.start, f.at.end)).toBe("1985");
    expect(f.text).toBe("2008 with Amendments 1 to 4");
  });

  it("offers no edition fix when the clause already cites the current edition", () => {
    expect(buildFixes(NO_MAKE).fixes.map((f) => f.id)).not.toContain("fix-edition");
  });

  it("keeps Fe 415, which already meets the elongation rule, and caps its proof stress at 498", () => {
    const { fixes, grade } = buildFixes(FE415);
    expect(grade).toBe("Fe 415");
    expect(fixes.find((f) => f.id === "fix-overstrength")!.text).toContain("not more than 498 N/mm2");
  });

  it("leaves out the Agt fix for Fe 415, since IS 1786 Table 3 sets no Agt minimum for it", () => {
    expect(buildFixes(FE415).fixes.map((f) => f.id)).toEqual(["fix-edition", "fix-grade", "fix-ratio", "fix-overstrength", "fix-certification"]);
  });

  it("strikes the product phrase with the grade when one runs into the other", () => {
    const f = buildFixes(FE415).fixes.find((x) => x.id === "fix-grade")!;
    expect(FE415.slice(f.at.start, f.at.end)).toBe("TMT bars, Fe 415");
    expect(f.text).toBe("High strength deformed steel bars, grade Fe 415");
  });

  it("replaces just the grade when other words sit between it and the product", () => {
    const t = "TMT bars of size 8 mm to 25 mm, Fe 500 grade, conforming to IS 1786:2008.";
    const f = buildFixes(t).fixes.find((x) => x.id === "fix-grade")!;
    expect(t.slice(f.at.start, f.at.end)).toBe("Fe 500 grade");
    expect(f.text).toBe("grade Fe 500D");
  });

  it("appends the certification sentence when the clause has no make phrase to replace", () => {
    const f = buildFixes(NO_MAKE).fixes.find((x) => x.id === "fix-certification")!;
    expect(f.op).toBe("insert");
    expect(f.at).toEqual({ start: NO_MAKE.length, end: NO_MAKE.length });
    expect(f.text).toMatch(/^ Each bundle shall bear the BIS Standard Mark .* requires\.$/);
  });

  it("names no grade and offers no fix when no permitted grade keeps the design strength", () => {
    expect(buildFixes("Steel bars, Fe 600, conforming to IS 1786:2008.")).toEqual({ fixes: [], grade: null });
  });

  it("needs a citation to place the inserted requirements", () => {
    const ids = buildFixes("TMT bars, Fe 500D, of approved make.").fixes.map((f) => f.id);
    expect(ids).toEqual(["fix-grade", "fix-certification"]);
  });

  it("returns the fixes it builds in FIX_ORDER", () => {
    const ids = buildFixes(FE415).fixes.map((f) => f.id);
    const ranks = ids.map((id) => FIX_ORDER.indexOf(id as (typeof FIX_ORDER)[number]));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });
});

describe("applyFixes", () => {
  const text = "abcdefghij";

  it("returns the original as one kept segment when nothing is applied", () => {
    expect(applyFixes(text, [fix("fix-grade", "replace", 2, 4, "XY")], [])).toEqual({ segments: [{ kind: "keep", text }], text });
  });

  it("splits a replacement into a deletion and an insertion at the same place", () => {
    const r = applyFixes(text, [fix("fix-grade", "replace", 2, 4, "XY")], ["fix-grade"]);
    expect(r.segments).toEqual([
      { kind: "keep", text: "ab" },
      { kind: "del", text: "cd", fixId: "fix-grade" },
      { kind: "ins", text: "XY", fixId: "fix-grade" },
      { kind: "keep", text: "efghij" },
    ]);
    expect(r.text).toBe("abXYefghij");
  });

  it("puts inserts at one position in FIX_ORDER, whatever order they were applied in", () => {
    const fixes = [fix("fix-agt", "insert", 10, 10, " C"), fix("fix-ratio", "insert", 10, 10, " A"), fix("fix-overstrength", "insert", 10, 10, " B")];
    const forward = applyFixes(text, fixes, ["fix-ratio", "fix-overstrength", "fix-agt"]).text;
    const backward = applyFixes(text, fixes, ["fix-agt", "fix-overstrength", "fix-ratio"]).text;
    expect(forward).toBe("abcdefghij A B C");
    expect(backward).toBe(forward);
  });

  it("places an insert before a replacement that starts at the same offset", () => {
    const fixes = [fix("fix-grade", "replace", 0, 3, "Z"), fix("fix-ratio", "insert", 0, 0, ">")];
    expect(applyFixes(text, fixes, ["fix-grade", "fix-ratio"]).text).toBe(">Zdefghij");
  });

  it("ignores fixes that were not applied", () => {
    const fixes = [fix("fix-grade", "replace", 0, 3, "Z"), fix("fix-ratio", "insert", 10, 10, "!")];
    expect(applyFixes(text, fixes, ["fix-ratio"]).text).toBe("abcdefghij!");
  });

  it("throws when two applied replacements overlap", () => {
    const fixes = [fix("fix-edition", "replace", 0, 5, "A"), fix("fix-grade", "replace", 3, 8, "B")];
    expect(() => applyFixes(text, fixes, ["fix-edition", "fix-grade"])).toThrow("fix-grade overlaps fix-edition");
  });

  it("accepts replacements that touch end to start", () => {
    const fixes = [fix("fix-edition", "replace", 0, 5, "A"), fix("fix-grade", "replace", 5, 10, "B")];
    expect(applyFixes(text, fixes, ["fix-edition", "fix-grade"]).text).toBe("AB");
  });
});

describe("the fix pass on a Fe 415 clause", () => {
  const input = { clauseText: FE415, useCodeApplies: true };

  it("starts with five gaps, the grade itself already meeting IS 13920", () => {
    expect(solve([], input).gaps.map((g) => g.id)).toEqual(["edition", "ratio", "overstrength", "agt-test", "certification"]);
  });

  it("re-reads the fixed clause as Fe 415 alone, meeting every check", () => {
    const s = solve(
      buildFixes(FE415).fixes.map((f) => f.id),
      input,
    );
    expect(s.admitted).toEqual(["Fe 415"]);
    expect(s.requirements.proofStressCap).toBe(498);
    expect(s.requirements.tsYsRange).toEqual([1.15, 1.25]);
    expect(s.checks.every((c) => c.status === "meets")).toBe(true);
  });
});
