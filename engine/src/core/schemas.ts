// Schemas for the hand-typed files under data/. data.ts parses every file through one of these at
// load, so a typo, a missing source or an unknown grade fails with the file and the field that
// broke instead of skewing a count. Objects are strict: a misspelt key is an error, not a field
// the engine silently ignores. Keys follow the order the files use, because parsing rebuilds each
// object in schema order and the derived JSON must stay byte for byte the same.
import { z } from "zod";
import { GRADES } from "../types";

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected a YYYY-MM-DD date");

export const sourceRef = z.strictObject({
  label: z.string().min(1),
  url: z.url({ protocol: /^https$/ }),
  checkedOn: isoDate,
});

export const grade = z.enum(GRADES);
export const zone = z.enum(["II", "III", "IV", "V"]);
const finite = z.number().refine(Number.isFinite, "expected a finite number");

export const gradeRow = z.strictObject({
  grade,
  proofStressMin: finite,
  proofStressMax: finite.nullable(),
  tsYsMin: finite,
  tsMin: finite.nullable(),
  elongationMin: finite,
  agtMin: finite.nullable(),
  agtOnlyIfPurchaserAsks: z.boolean(),
  source: sourceRef,
});

export const table3File = z.strictObject({
  table: z.string(),
  typedFrom: z.string(),
  notes: z.array(z.string()),
  rows: z.array(gradeRow),
});

export const useCodeRule = z.strictObject({
  id: z.enum(["elongation-min", "ts-ys-min", "ts-ys-max", "grade-list", "overstrength-cap"]),
  clause: z.string().min(1),
  zones: z.array(zone).min(1),
  kind: z.enum(["min", "max", "one-of", "cap-over-characteristic"]),
  value: z.union([finite, z.array(finite).min(1)]),
  label: z.string().min(1),
  text: z.string().min(1),
  source: sourceRef,
});

export const rulesFile = z.strictObject({
  standard: z.string(),
  scope: z.strictObject({
    clause: z.string(),
    text: z.string(),
    mandatoryZones: z.array(zone),
    optionalZones: z.array(zone),
    steelScope: z.string(),
    source: sourceRef,
  }),
  rules: z.array(useCodeRule),
});

export const cityZone = z.strictObject({
  city: z.string().min(1),
  names: z.array(z.string().min(1)).min(1),
  zone,
  z: finite.positive(),
  source: sourceRef,
});

export const citiesFile = z.strictObject({
  table: z.string(),
  note: z.string(),
  rows: z.array(cityZone),
});

export const useLabel = z.strictObject({
  id: z.string().min(1),
  label: z.string().min(1),
  rcBuilding: z.boolean(),
});

export const useLabelsFile = z.strictObject({
  note: z.string(),
  labels: z.array(useLabel),
});

export const certificationOrder = z.strictObject({
  name: z.string().min(1),
  soNumber: z.string().min(1),
  dated: isoDate,
  scheme: z.string(),
  serial: z.int().positive(),
  standard: z.string().min(1),
  minSizeMm: finite.positive(),
  licenceCheck: z.string(),
  mark: z.string().min(1),
  deferrals: z.string(),
  source: sourceRef,
  licenceSource: sourceRef,
});

export const sampleInput = z.strictObject({
  id: z.literal("clause-4-2"),
  clauseText: z.string().min(1),
  siteText: z.string().min(1),
  siteGloss: z.string(),
  siteLang: z.enum(["hi", "en"]),
  isSample: z.literal(true),
  note: z.string().optional(),
});

const year = z.int().min(1900).max(2100);

export const amendment = z.strictObject({
  no: z.int().positive(),
  issued: z.string().regex(/^\d{4}-\d{2}$/, "expected a YYYY-MM month"),
  summary: z.string().min(1),
  source: sourceRef,
});

export const standardRecord = z.strictObject({
  id: z.string().regex(/^(IS|SP) \d+( \(Part \d+\))?$/, 'expected an id such as "IS 1786" or "IS 1893 (Part 1)"'),
  // 0 marks a series such as IS 228, whose parts carry their own years
  year: z.union([z.literal(0), year]),
  revision: z.string(),
  title: z.string().min(1),
  shortTitle: z.string().min(1),
  product: z.string().min(1).optional(),
  status: z.enum(["current", "withdrawn"]),
  committee: z.string(),
  aspect: z.string(),
  allied: z.enum(["test-method", "supply", "use-code", "installation"]).optional(),
  editions: z.array(year),
  amendmentCount: z.int().nonnegative(),
  amendments: z.array(amendment),
  cites: z.array(z.strictObject({ id: z.string().min(1), year: year.nullable() })),
  citedBy: z.array(z.string().min(1)),
  scope: z.string().min(1),
  source: sourceRef,
});

/** Parses one data file, or throws "data check failed: <file> <path>: <message>" for its first problem. */
export function parseDataFile<S extends z.ZodType>(schema: S, value: unknown, file: string): z.output<S> {
  const r = schema.safeParse(value);
  if (r.success) return r.data;
  const issue = r.error.issues[0];
  const at = issue.path.map((p) => (typeof p === "number" ? `[${p}]` : `.${String(p)}`)).join("");
  throw new Error(`data check failed: ${file}${at ? ` ${at.replace(/^\./, "")}` : ""}: ${issue.message}`);
}
