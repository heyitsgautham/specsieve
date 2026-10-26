// pnpm engine check [--city <town> | --zone <II..V>] [--use <label>] [--apply all|<fix,...>] [--json] "<clause>"
//
// Checks any clause from the command line through checkClause, the same check POST /api/check
// answers. Prints a summary, or the full result as JSON with --json.
import { parseArgs } from "node:util";
import { FIX_ORDER, USE_LABELS, checkClause, type CheckInput } from "../core";
import type { Zone } from "../types";
import type { Io } from "./cli";

export const CHECK_USAGE = 'usage: pnpm engine check [--city <town> | --zone II|III|IV|V] [--use <label>] [--apply all|<fix,...>] [--json] "<clause>"';

const ZONES: readonly string[] = ["II", "III", "IV", "V"];

/** Runs the check command. Exit codes: 0 done, 1 the engine refused the clause, 2 bad usage. */
export function checkCommand(args: string[], io: Io): number {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: { city: { type: "string" }, zone: { type: "string" }, use: { type: "string" }, apply: { type: "string" }, json: { type: "boolean" } },
    });
  } catch (e) {
    io.log.error((e as Error).message, { usage: CHECK_USAGE });
    return 2;
  }
  const { values: v, positionals } = parsed;
  const usage = (msg: string) => {
    io.log.error(msg, { usage: CHECK_USAGE });
    return 2;
  };
  const clauseText = positionals.join(" ").trim();
  if (!clauseText) return usage("check needs the clause text");
  if (v.city && v.zone) return usage("give --city or --zone, not both");
  if (v.zone && !ZONES.includes(v.zone)) return usage(`--zone must be one of ${ZONES.join(", ")}, got "${v.zone}"`);
  if (v.use && !USE_LABELS.some((u) => u.id === v.use)) return usage(`--use must be one of ${USE_LABELS.map((u) => u.id).join(", ")}, got "${v.use}"`);
  const applied = v.apply === "all" ? [...FIX_ORDER] : (v.apply ?? "").split(",").filter(Boolean);

  const input: CheckInput = { clauseText, site: { city: v.city, zone: v.zone as Zone | undefined, use: v.use }, applied };
  const r = checkClause(input);
  if ("error" in r) {
    io.log.error(r.message, { error: r.error });
    return 1;
  }
  if (v.json) {
    io.out(JSON.stringify(r, null, 2));
    return 0;
  }
  const site = [r.site.city, r.site.zone && `Zone ${r.site.zone}`, r.site.use].filter(Boolean).join(", ") || "no site given";
  io.out(`site       ${site}, IS 13920 ${r.site.useCodeApplies ? "applies" : "does not apply"}`);
  io.out(`admits     ${r.admitted.length ? r.admitted.join(", ") : "no grade"}`);
  if (r.worstCase) io.out(`worst case ${r.worstCase.grade}, ${r.worstCase.elongation} % elongation, fails ${r.worstCase.failed.join(", ")}`);
  io.out(`gaps       ${r.gaps.length}`);
  for (const g of r.gaps) io.out(`  ${g.id.padEnd(14)} ${g.detail}`);
  if (r.applied.length) io.out(`applied    ${r.applied.join(", ")}`);
  const open = r.fixes.filter((f) => !r.applied.includes(f.id));
  if (open.length) io.out(`fixes      ${open.map((f) => f.id).join(", ")}`);
  if (r.applied.length) io.out(`clause     ${r.clauseText}`);
  return 0;
}
