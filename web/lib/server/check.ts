// POST /api/check: the solver the workspace runs on the sample, for any clause a caller sends.
// The request is parsed with zod at the door; everything after it is the engine's own core, the
// same parse, site walk, checks and fixes the browser runs.
// The use of the building comes as a label id rather than free text, because matching free text
// to a use needs the embedding model, which only runs at build time.
import { z } from "zod";
import { CITIES, FIX_ORDER, USE_LABELS, buildFixes, findCity, findStandard, parseClause, solve, walk } from "@specsieve/engine/core";
import type { Fix, Grade, Zone } from "@specsieve/engine/types";

export const MAX_BODY_BYTES = 16 * 1024;
export const MAX_CLAUSE_CHARS = 4000;

const USE_IDS = USE_LABELS.map((u) => u.id) as [string, ...string[]];

export const checkRequest = z.strictObject({
  clauseText: z.string().trim().min(1, "clauseText is empty").max(MAX_CLAUSE_CHARS, `clauseText is longer than ${MAX_CLAUSE_CHARS} characters`),
  site: z
    .strictObject({
      // a town name from IS 1893 (Part 1) Annex E, in English, an old English name or Hindi
      city: z.string().trim().min(1).max(200).optional(),
      zone: z.enum(["II", "III", "IV", "V"]).optional(),
      use: z.enum(USE_IDS).optional(),
    })
    .refine((s) => !(s.city && s.zone), "give site.city or site.zone, not both")
    .optional(),
  // fix ids to apply, in any order; the solver applies them in FIX_ORDER
  applied: z.array(z.enum(FIX_ORDER)).max(FIX_ORDER.length).optional(),
});

export type CheckRequest = z.infer<typeof checkRequest>;

export type CheckError = { status: 400 | 422; error: string; message: string; issues?: { path: string; message: string }[] };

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

/** Zod's issues as path and message pairs a caller can show next to a field. */
export function issuesOf(error: z.ZodError): { path: string; message: string }[] {
  return error.issues.map((i) => ({ path: i.path.map(String).join(".") || "(body)", message: i.message }));
}

export function checkClause(req: CheckRequest): CheckResult | CheckError {
  const parsed = parseClause(req.clauseText);
  if (!parsed.gradePhrase && !parsed.cited) {
    return {
      status: 422,
      error: "not_a_steel_clause",
      message: 'Found neither a grade such as "Fe 500" nor a cited standard such as "IS 1786:2008" in clauseText.',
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
