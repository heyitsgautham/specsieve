// pnpm engine build              embed and match, then derive analysis, allied and stats
// pnpm engine derive             derive only, from the match.json already on disk
// pnpm engine match "<text>"     rank the catalogue for any text, in any language the model knows
// pnpm engine check "<clause>"   check a clause, see check-command.ts for the options
//
// Results go to stdout. Progress and errors go to stderr through log.ts.
// Exit codes: 0 done, 1 failed, 2 bad usage.
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createLogger, type Logger } from "./log";
import { derive, writeMatch } from "./story";
import { MODEL, THRESHOLD, matchAll, matchOne } from "./match";
import { checkCommand } from "./check-command";
import { ROOT } from "./paths";
import { parseProbes } from "./probes";

export const USAGE = 'usage: pnpm engine build | derive | match "<text>" | check "<clause>"';

export interface Io {
  out: (line: string) => void;
  log: Logger;
}

function printStats(io: Io, stats: object) {
  for (const [k, v] of Object.entries(stats)) io.out(`  ${k.padEnd(26)} ${JSON.stringify(v)}`);
}

export async function main(argv: string[], io: Io): Promise<number> {
  const [cmd, ...rest] = argv;
  if (cmd === "build") {
    const file = path.join(ROOT, "data/samples/probes.json");
    const probes = parseProbes(JSON.parse(readFileSync(file, "utf8")));
    io.log.info("matching", { model: MODEL, threshold: THRESHOLD, probes: probes.length });
    const match = await matchAll(probes);
    writeMatch(match);
    for (const h of match.sample.hits) io.out(`  ${h.similarity.toFixed(3)}  ${h.role.padEnd(13)} ${h.id}:${h.year}  ${h.via}`);
    for (const p of match.probes)
      io.out(`  probe ${p.inputId.padEnd(16)} best ${p.bestSimilarity.toFixed(3)} ${p.outOfCatalogue ? "not in our catalogue" : `top ${p.hits[0]?.id}`}`);
    io.out(`  use ${match.useScores.map((u) => `${u.label} ${u.similarity}`).join(", ")}`);
    const { stats } = derive();
    io.log.info("wrote data/derived", { files: ["match.json", "analysis.json", "allied.json", "stats.json"] });
    printStats(io, stats);
    return 0;
  }
  if (cmd === "derive") {
    const { stats } = derive();
    io.log.info("wrote data/derived", { files: ["analysis.json", "allied.json", "stats.json"] });
    printStats(io, stats);
    return 0;
  }
  if (cmd === "match") {
    const text = rest.join(" ").trim();
    if (!text) {
      io.log.error("match needs the text to rank", { usage: USAGE });
      return 2;
    }
    const r = await matchOne(text);
    if (r.outOfCatalogue) io.out(`not in our catalogue yet, best match ${r.bestSimilarity.toFixed(3)} is under ${r.threshold}`);
    for (const h of r.hits) io.out(`  ${h.similarity.toFixed(3)}  ${h.role.padEnd(10)} ${h.id}:${h.year}  ${h.title}`);
    return 0;
  }
  if (cmd === "check") return checkCommand(rest, io);
  io.log.error(cmd ? `unknown command "${cmd}"` : "no command given", { usage: USAGE });
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let log: Logger;
  try {
    log = createLogger({ level: process.env.LOG_LEVEL, format: process.env.LOG_FORMAT });
  } catch (e) {
    console.error((e as Error).message);
    process.exit(2);
  }
  main(process.argv.slice(2), { out: (line) => console.log(line), log }).then(
    (code) => {
      process.exitCode = code;
    },
    (e: unknown) => {
      log.error(e instanceof Error ? e.message : String(e));
      process.exitCode = 1;
    },
  );
}
