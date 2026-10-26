import { describe, expect, it } from "vitest";
import { findHits, matcher, privateTerms } from "./private-names-lib";

describe("privateTerms", () => {
  it("takes every NEXT_PUBLIC_ value but the public ones, plus PRIVATE_TERMS", () => {
    const env = { NEXT_PUBLIC_PRODUCT: "SpecSieve", NEXT_PUBLIC_EVENT: "Expo 26", NEXT_PUBLIC_PS: " PS-12 ", PRIVATE_TERMS: "Acme Labs| |zqx", HOME: "/x" };
    expect(privateTerms(env)).toEqual(["expo 26", "ps-12", "acme labs", "zqx"]);
  });

  it("lets PUBLIC_ENV_KEYS widen what may be published", () => {
    expect(privateTerms({ PUBLIC_ENV_KEYS: "NEXT_PUBLIC_PRODUCT, NEXT_PUBLIC_EVENT", NEXT_PUBLIC_EVENT: "Expo" })).toEqual([]);
  });
});

describe("matcher", () => {
  it("matches a short term only as a whole word", () => {
    expect(matcher("zqx").test("team ZQX wins")).toBe(true);
    expect(matcher("zqx").test("a zqxion")).toBe(false);
    expect(matcher("zqx").test("%zqxs")).toBe(false);
  });

  it("matches a short Hindi term as a whole word, which \\b never did", () => {
    expect(matcher("टप").test("टीम टप की ओर से")).toBe(true);
    // the same letters inside a longer word, or carrying a vowel sign, are a different word
    expect(matcher("टप").test("टपका")).toBe(false);
    expect(matcher("टप").test("टपी")).toBe(false);
  });

  it("matches a longer term anywhere, ignoring case", () => {
    expect(matcher("acme labs").test("Built at ACME LABSx")).toBe(true);
  });

  it("treats regex characters in a term as text", () => {
    expect(matcher("c++").test("written in c++ code")).toBe(true);
    expect(matcher("a.b").test("axb")).toBe(false);
  });
});

describe("findHits", () => {
  it("names each file whose text or path holds a term", () => {
    const files = [
      { path: "docs/team.md", text: "By Acme Labs" },
      { path: "acme-labs-notes.txt", text: "" },
      { path: "README.md", text: "nothing here" },
    ];
    expect(findHits(files, ["acme labs", "acme-labs"])).toEqual(['docs/team.md: "acme labs"', 'acme-labs-notes.txt: "acme-labs"']);
  });
});
