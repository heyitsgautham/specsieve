import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../src/node/paths";
import { parseProbes } from "../src/node/probes";

describe("parseProbes", () => {
  it("accepts the committed probes file and keeps only id and text", () => {
    const probes = parseProbes(JSON.parse(readFileSync(path.join(ROOT, "data/samples/probes.json"), "utf8")));
    expect(probes.length).toBeGreaterThan(0);
    expect(probes[0]).toEqual({ id: "office-chairs", text: "Office chairs with armrests and adjustable height, 50 numbers" });
  });

  it("needs a top-level probes array", () => {
    expect(() => parseProbes(null)).toThrow("expected a top-level `probes` array");
    expect(() => parseProbes({ probes: {} })).toThrow("expected a top-level `probes` array");
  });

  it("names the probe and the field that is wrong", () => {
    expect(() => parseProbes({ probes: ["x"] })).toThrow("probes[0] must be an object");
    expect(() => parseProbes({ probes: [{ id: " ", text: "a" }] })).toThrow("probes[0].id must be a non-empty string");
    expect(() => parseProbes({ probes: [{ id: "a", text: "a" }, { id: "b" }] })).toThrow("probes[1].text must be a non-empty string");
  });

  it("rejects a repeated id", () => {
    expect(() =>
      parseProbes({
        probes: [
          { id: "a", text: "one" },
          { id: "a", text: "two" },
        ],
      }),
    ).toThrow('probes[1].id "a" repeats an earlier probe');
  });
});
