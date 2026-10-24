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
