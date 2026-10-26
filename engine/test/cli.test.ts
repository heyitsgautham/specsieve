import { describe, expect, it } from "vitest";
import { USAGE, main } from "../src/node/cli";
import { createLogger } from "../src/node/log";

// Only the paths that never load the embedding model or write data/derived run here.
function run(argv: string[]) {
  const out: string[] = [];
  const err: string[] = [];
  const io = { out: (l: string) => out.push(l), log: createLogger({ write: (l) => err.push(l) }) };
  return main(argv, io).then((code) => ({ code, out, err }));
}

describe("main", () => {
  it("exits 2 with the usage when no command is given", async () => {
    const r = await run([]);
    expect(r.code).toBe(2);
    expect(r.out).toEqual([]);
    expect(r.err[0]).toContain("no command given");
    expect(r.err[0]).toContain(JSON.stringify(USAGE));
  });

  it("exits 2 on an unknown command", async () => {
    const r = await run(["rebuild"]);
    expect(r.code).toBe(2);
    expect(r.err[0]).toContain('unknown command "rebuild"');
  });

  it("exits 2 when match has no text, before loading the model", async () => {
    const r = await run(["match", " ", ""]);
    expect(r.code).toBe(2);
    expect(r.err[0]).toContain("match needs the text to rank");
  });
});

describe("check", () => {
  const clause = "TMT bars Fe 500 grade or higher, conforming to IS 1786:1985, of approved make.";

  it("prints the admitted grades, the worst case and every gap for a site", async () => {
    const r = await run(["check", "--city", "Chennai", "--use", "school", clause]);
    expect(r.code).toBe(0);
    expect(r.out[0]).toBe("site       Chennai, Zone III, school, IS 13920 applies");
    expect(r.out[1]).toBe("admits     Fe 500, Fe 500D, Fe 500S, Fe 550, Fe 550D, Fe 600, Fe 650, Fe 700");
    expect(r.out[2]).toBe("worst case Fe 700, 10 % elongation, fails elongation-min, grade-list, ts-ys-min");
    expect(r.out[3]).toBe("gaps       6");
    expect(r.out.at(-1)).toBe("fixes      fix-edition, fix-grade, fix-ratio, fix-overstrength, fix-agt, fix-certification");
  });

  it("applies every fix with --apply all and prints the finished clause", async () => {
    const r = await run(["check", "--zone", "IV", "--use", "hospital", "--apply", "all", clause]);
    expect(r.code).toBe(0);
    expect(r.out).toContain("admits     Fe 500D");
    expect(r.out).toContain("gaps       0");
    expect(r.out.at(-1)).toMatch(/^clause {5}High strength deformed steel bars, grade Fe 500D, conforming to IS 1786:2008 with Amendments 1 to 4\./);
  });

  it("prints the whole result as JSON with --json", async () => {
    const r = await run(["check", "--json", "--apply", "fix-edition", clause]);
    const json = JSON.parse(r.out.join("\n"));
    expect(json.applied).toEqual(["fix-edition"]);
    expect(json.site.useCodeApplies).toBe(false);
  });

  it("exits 2 on bad usage, before checking anything", async () => {
    for (const argv of [
      ["check"],
      ["check", "--use", "stadium", clause],
      ["check", "--zone", "VI", clause],
      ["check", "--city", "Pune", "--zone", "III", clause],
      ["check", "--colour", clause],
    ]) {
      const r = await run(argv);
      expect(r.code, argv.join(" ")).toBe(2);
      expect(r.out).toEqual([]);
    }
  });

  it("exits 1 when the engine refuses the clause, with its reason", async () => {
    const r = await run(["check", "Office chairs with armrests"]);
    expect(r.code).toBe(1);
    expect(r.err[0]).toContain("error=not_a_steel_clause");
  });
});
