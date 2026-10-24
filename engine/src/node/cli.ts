// pnpm engine build              embed and match, then derive analysis, allied and stats
// pnpm engine derive             derive only, from the match.json already on disk
// pnpm engine match "<text>"     rank the catalogue for any text, in any language the model knows
import { readFileSync } from "node:fs";
import path from "node:path";
import { derive, writeMatch } from "./story";
import { MODEL, THRESHOLD, matchAll, matchOne } from "./match";
import { ROOT } from "./paths";

const [cmd, ...rest] = process.argv.slice(2);

function printStats(stats: Record<string, unknown>) {
  for (const [k, v] of Object.entries(stats)) console.log(`  ${k.padEnd(26)} ${JSON.stringify(v)}`);
}

if (cmd === "build") {
  const probes = JSON.parse(readFileSync(path.join(ROOT, "data/samples/probes.json"), "utf8")).probes as { id: string; text: string }[];
  console.log(`matching with ${MODEL}, threshold ${THRESHOLD}`);
  const match = await matchAll(probes);
  writeMatch(match);
  for (const h of match.sample.hits) console.log(`  ${h.similarity.toFixed(3)}  ${h.role.padEnd(13)} ${h.id}:${h.year}  ${h.via}`);
  for (const p of match.probes)
    console.log(`  probe ${p.inputId.padEnd(16)} best ${p.bestSimilarity.toFixed(3)} ${p.outOfCatalogue ? "not in our catalogue" : `top ${p.hits[0]?.id}`}`);
  console.log(`  use ${match.useScores.map((u) => `${u.label} ${u.similarity}`).join(", ")}`);
  const { stats } = derive();
  console.log("wrote data/derived/match.json, analysis.json, allied.json, stats.json");
  printStats(stats as unknown as Record<string, unknown>);
} else if (cmd === "derive") {
  const { stats } = derive();
  console.log("wrote data/derived/analysis.json, allied.json, stats.json");
  printStats(stats as unknown as Record<string, unknown>);
} else if (cmd === "match") {
  const text = rest.join(" ").trim();
  if (!text) throw new Error('usage: pnpm engine match "<text>"');
  const r = await matchOne(text);
  if (r.outOfCatalogue) console.log(`not in our catalogue yet, best match ${r.bestSimilarity.toFixed(3)} is under ${r.threshold}`);
  for (const h of r.hits) console.log(`  ${h.similarity.toFixed(3)}  ${h.role.padEnd(10)} ${h.id}:${h.year}  ${h.title}`);
} else {
  console.log("usage: cli.ts build | derive | match <text>");
  process.exit(1);
}
