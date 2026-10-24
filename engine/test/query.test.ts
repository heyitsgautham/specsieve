// The text side of matching, which runs without the model: what gets embedded and how scores compare.
import { describe, expect, it } from "vitest";
import { standard } from "../src/core";
import { catalogueText, cosine, queryText } from "../src/node/match";

describe("queryText", () => {
  it("strips the clause number and the cited standard, so matching rests on meaning", () => {
    expect(queryText("4.2 Reinforcement steel. TMT bars, Fe 500, conforming to IS 1786:1985, of approved make.")).toBe(
      "Reinforcement steel. TMT bars, Fe 500, of approved make.",
    );
  });

  it("strips a citation with a Part number", () => {
    expect(queryText("Tensile test conforming to IS 1608 (Part 1):2018")).toBe("Tensile test");
  });

  it("leaves text with no clause number or citation as it is", () => {
    expect(queryText("steel rods for RCC columns")).toBe("steel rods for RCC columns");
  });
});

describe("catalogueText", () => {
  it("embeds a standard by its title and scope, never its number", () => {
    const s = standard("IS 1786");
    expect(catalogueText(s)).toBe(`${s.title}. ${s.scope}`);
  });
});

describe("cosine", () => {
  it("is the dot product of two normalised vectors", () => {
    expect(cosine([1, 0], [1, 0])).toBe(1);
    expect(cosine([1, 0], [0, 1])).toBe(0);
    expect(cosine([0.6, 0.8], [0.8, 0.6])).toBeCloseTo(0.96, 10);
  });
});
