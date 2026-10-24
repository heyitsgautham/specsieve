// The site walk: reading the city and use from site text, and which codes the site brings in.
import { describe, expect, it } from "vitest";
import { USE_LABELS, alliedRows, findCity, readSite, useCodeApplies, walk } from "../src/core";
import { ALLIED } from "../src/core/derived";
import type { UseLabel } from "../src/types";

const label = (id: string): UseLabel => USE_LABELS.find((u) => u.id === id)!;

describe("findCity", () => {
  it("matches names without regard to case", () => {
    expect(findCity("site at NEW DELHI cantonment")?.city.city).toBe("Delhi");
  });

  it("takes the city named first when the text names two", () => {
    expect(findCity("Supplier in Mumbai, site in Pune")?.city.city).toBe("Mumbai");
  });
});

describe("readSite", () => {
  it("takes the use with the highest similarity, whatever order the scores arrive in", () => {
    const r = readSite("Hospital block, Guwahati", [
      { id: "school", label: "school building", similarity: 0.31 },
      { id: "hospital", label: "hospital building", similarity: 0.62 },
    ]);
    expect(r.city?.zone).toBe("V");
    expect(r.matchedOn).toBe("Guwahati");
    expect(r.use).toEqual({ ...label("hospital"), similarity: 0.62 });
  });

  it("reads no use when there are no scores, and no city when none is named", () => {
    expect(readSite("somewhere", [])).toEqual({ city: null, matchedOn: null, use: null });
  });
});

describe("walk", () => {
  it("brings in nothing without a zone", () => {
    expect(walk(null, label("school"))).toEqual([]);
  });

  it("brings in only the zone code for a structure that is not an RC building", () => {
    expect(walk("V", label("bridge")).map((e) => e.id)).toEqual(["IS 1893 (Part 1)"]);
  });

  it.each(["III", "IV", "V"] as const)("brings in IS 13920 and IS 456 for an RC hospital in Zone %s", (zone) => {
    const edges = walk(zone, label("hospital"));
    expect(edges.map((e) => e.id)).toEqual(["IS 1893 (Part 1)", "IS 13920", "IS 456"]);
    expect(edges[1].why).toBe(`From the use, not the text. RC hospital building in Zone ${zone}, cl 1.1.1`);
  });
});

describe("useCodeApplies", () => {
  it("is true for an RC building in a mandatory zone", () => {
    expect(useCodeApplies("III", label("office"))).toBe(true);
  });

  it("is false in Zone II, for a non-RC use, or with no use", () => {
    expect(useCodeApplies("II", label("office"))).toBe(false);
    expect(useCodeApplies("IV", label("warehouse"))).toBe(false);
    expect(useCodeApplies("IV", null)).toBe(false);
  });
});

describe("alliedRows", () => {
  const rows = alliedRows();

  it("leaves the product itself out", () => {
    expect(rows.map((r) => r.id)).not.toContain("IS 1786");
  });

  it("groups rows as test methods, supply, use codes, then installation", () => {
    const groups = rows.map((r) => r.group);
    expect([...new Set(groups)]).toEqual(["test-method", "supply", "use-code", "installation"]);
  });

  it("sorts ids within a group by number, so IS 228 comes before IS 1599", () => {
    expect(rows.filter((r) => r.group === "test-method").map((r) => r.id)).toEqual(["IS 228", "IS 1599", "IS 1608 (Part 1)", "IS 2770 (Part 1)"]);
  });

  it("marks which side of the citation each row came from", () => {
    const edge = (id: string) => rows.find((r) => r.id === id)?.edge;
    expect([edge("IS 1599"), edge("IS 13920"), edge("IS 9417")]).toEqual(["cites", "cited-by", "both"]);
  });

  it("flags a newer edition only when both editions are known", () => {
    for (const r of rows) expect(r.newer).toBe(r.citedYear !== null && r.latestYear !== null && r.latestYear > r.citedYear);
  });

  it("matches the allied.json the engine wrote", () => {
    expect(ALLIED).toEqual(rows);
  });
});
