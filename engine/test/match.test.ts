// Checks the build-time match file: the product, the use read from Hindi, the walk,
// and that unrelated inputs land in "not in our catalogue yet" instead of a rebar answer.
import { describe, expect, it } from "vitest";
import match from "../../data/derived/match.json";

describe("match.json for the sample clause", () => {
  it("ranks IS 1786 as the product, by meaning, with the citation stripped from the query", () => {
    const product = match.sample.hits.find((h) => h.role === "product");
    expect(product?.id).toBe("IS 1786");
    expect(match.sample.input).not.toMatch(/IS\s*1786/);
  });

  it("reads the Hindi site text as a school building", () => {
    expect(match.useScores[0].id).toBe("school");
  });

  it("brings in IS 13920 from the use, not the text", () => {
    const hit = match.sample.hits.find((h) => h.id === "IS 13920");
    expect(hit?.via).toBe("use-walk");
    expect(hit?.role).toBe("use-code");
  });

  it("calls similarity a cosine score in [-1, 1], never a probability", () => {
    for (const h of match.sample.hits) expect(Math.abs(h.similarity)).toBeLessThanOrEqual(1);
  });
});

describe("probes", () => {
  const probe = (id: string) => match.probes.find((p) => p.inputId === id)!;

  it.each(["office-chairs", "led-lights"])("%s is not in our catalogue", (id) => {
    expect(probe(id).outOfCatalogue).toBe(true);
    expect(probe(id).hits).toEqual([]);
  });

  it.each(["rebar-plain-en", "rebar-hi"])("%s finds IS 1786", (id) => {
    expect(probe(id).outOfCatalogue).toBe(false);
    expect(probe(id).hits[0].id).toBe("IS 1786");
  });
});
