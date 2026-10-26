// The request schema for POST /api/check. The body is parsed with zod at the door, and the parsed
// request goes to checkClause in engine/src/core/check.ts, the same parse, site walk, checks and
// fixes the browser runs.
import { z } from "zod";
import { FIX_ORDER, USE_LABELS } from "@specsieve/engine/core";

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

/** Zod's issues as path and message pairs a caller can show next to a field. */
export function issuesOf(error: z.ZodError): { path: string; message: string }[] {
  return error.issues.map((i) => ({ path: i.path.map(String).join(".") || "(body)", message: i.message }));
}
