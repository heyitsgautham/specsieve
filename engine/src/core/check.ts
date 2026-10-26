// Checks any tender clause the way the workspace checks the sample: parse it, walk from the site
// to the codes, solve with the chosen fixes applied, and report what a supplier could ship.
// POST /api/check and `pnpm engine check` both answer through checkClause.
// The use of the building comes as a label id rather than free text, because matching free text
// to a use needs the embedding model, which only runs at build time.
import type { Fix, Grade, Zone } from "../types";
import { CITIES, USE_LABELS, findStandard } from "./data";
import { FIX_ORDER, buildFixes } from "./fixes";
import { parseClause } from "./parse";
import { solve } from "./solve";
import { findCity, walk } from "./walk";

export interface CheckInput {
  clauseText: string;
  site?: {
    city?: string; // a town name from IS 1893 (Part 1) Annex E, in English, an old English name or Hindi
    zone?: Zone;
    use?: string; // a USE_LABELS id
  };
  applied?: readonly string[]; // fix ids, in any order; the solver applies them in FIX_ORDER
}

export interface CheckError {
  status: 422;
  error: "not_a_steel_clause" | "unknown_city" | "fix_not_available";
  message: string;
}

export interface CheckResult {
  clause: {
    cited: { id: string; year: number; inCatalogue: boolean; currentYear: number | null } | null;
    grade: { text: string; base: Grade; orHigher: boolean } | null;
    sizeMm: [number, number] | null;
    make: string | null;
  };
  site: { city: string | null; zone: Zone | null; z: number | null; use: string | null; useCodeApplies: boolean; codes: ReturnType<typeof walk> };
  fixes: Omit<Fix, "at">[];
  applied: string[];
  clauseText: string;
  admitted: Grade[];
  worstCase: ReturnType<typeof solve>["worstCase"];
  checks: ReturnType<typeof solve>["checks"];
  gaps: ReturnType<typeof solve>["gaps"];
}

export function checkClause(req: CheckInput): CheckResult | CheckError {
  const parsed = parseClause(req.clauseText);
  if (!parsed.gradePhrase && !parsed.cited) {
    return {
      status: 422,
      error: "not_a_steel_clause",
      message: 'Found neither a grade such as "Fe 500" nor a cited standard such as "IS 1786:2008" in the clause text.',
    };
  }

  let city: (typeof CITIES)[number] | null = null;
  if (req.site?.city) {
    city = findCity(req.site.city)?.city ?? null;
    if (!city) {
      return {
        status: 422,
        error: "unknown_city",
        message: `"${req.site.city}" is not a town in the IS 1893 (Part 1) Annex E table. Send site.zone instead.`,
      };
    }
  }
  const zone = city?.zone ?? req.site?.zone ?? null;
  const use = USE_LABELS.find((u) => u.id === req.site?.use) ?? null;
  const codes = walk(zone, use);
  const useCodeApplies = codes.some((e) => e.role === "use-code");

  const { fixes } = buildFixes(req.clauseText);
  const available = new Set(fixes.map((f) => f.id));
  const missing = (req.applied ?? []).filter((id) => !available.has(id));
  if (missing.length) {
    return {
      status: 422,
      error: "fix_not_available",
      message: `This clause has no ${missing.join(", ")}. Its fixes are ${[...available].join(", ") || "none"}.`,
    };
  }
  const applied = FIX_ORDER.filter((id) => req.applied?.includes(id));
  const s = solve(applied, { clauseText: req.clauseText, useCodeApplies });

  const rec = parsed.cited ? findStandard(parsed.cited.id) : undefined;
  return {
    clause: {
      cited: parsed.cited ? { ...parsed.cited, inCatalogue: Boolean(rec), currentYear: rec?.year ?? null } : null,
      grade: parsed.gradePhrase,
      sizeMm: parsed.sizeMm,
      make: parsed.makePhrase,
    },
    site: { city: city?.city ?? null, zone, z: city?.z ?? null, use: use?.id ?? null, useCodeApplies, codes },
    fixes: fixes.map((f) => ({ id: f.id, gapId: f.gapId, op: f.op, text: f.text, label: f.label, cite: f.cite })),
    applied: s.applied,
    clauseText: s.clauseText,
    admitted: s.admitted,
    worstCase: s.worstCase,
    checks: s.checks,
    gaps: s.gaps,
  };
}
