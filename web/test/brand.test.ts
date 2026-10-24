import { afterEach, describe, expect, it, vi } from "vitest";

// BRAND reads the environment once, when the module loads, so each case loads a fresh copy.
async function loadBrand(env: Record<string, string>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import("../lib/brand");
}

afterEach(() => vi.unstubAllEnvs());

describe("BRAND", () => {
  it("falls back to the public defaults when nothing is set", async () => {
    const { BRAND } = await loadBrand({ NEXT_PUBLIC_PRODUCT: "", NEXT_PUBLIC_PS: "", NEXT_PUBLIC_EVENT: "", NEXT_PUBLIC_TAGLINE: "" });
    expect(BRAND).toEqual({ product: "SpecSieve", ps: "", event: "", tagline: "See what your spec lets through." });
  });

  it("takes the names from the environment when they are set", async () => {
    const { BRAND } = await loadBrand({
      NEXT_PUBLIC_PRODUCT: "Sieve",
      NEXT_PUBLIC_PS: "PS-1",
      NEXT_PUBLIC_EVENT: "Expo 2026",
      NEXT_PUBLIC_TAGLINE: "Read it twice.",
    });
    expect(BRAND).toEqual({ product: "Sieve", ps: "PS-1", event: "Expo 2026", tagline: "Read it twice." });
  });
});

describe("orgLine", () => {
  it("is just the org when no statement ID is set", async () => {
    const { orgLine } = await loadBrand({ NEXT_PUBLIC_PS: "" });
    expect(orgLine("Public Works Department")).toBe("Public Works Department");
  });

  it("puts the statement ID before the org", async () => {
    const { orgLine } = await loadBrand({ NEXT_PUBLIC_PS: "PS-1" });
    expect(orgLine("Public Works Department")).toBe("PS-1 · Public Works Department");
  });
});

describe("pageTitle", () => {
  it("joins the page and the product, or shows the product alone", async () => {
    const { pageTitle } = await loadBrand({ NEXT_PUBLIC_PRODUCT: "" });
    expect(pageTitle("Timeline")).toBe("Timeline · SpecSieve");
    expect(pageTitle()).toBe("SpecSieve");
  });
});
