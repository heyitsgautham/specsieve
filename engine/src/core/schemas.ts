// Schemas for the hand-typed files under data/. data.ts parses every file through one of these at
// load, so a typo, a missing source or an unknown grade fails with the file and the field that
// broke instead of skewing a count. Objects are strict: a misspelt key is an error, not a field
// the engine silently ignores. Keys follow the order the files use, because parsing rebuilds each
// object in schema order and the derived JSON must stay byte for byte the same.
import { z } from "zod/mini";
import en from "zod/v4/locales/en.js";
import { GRADES } from "../types";

// zod/mini keeps the browser bundle small and ships no messages, so load the English ones.
z.config(en());

export const nonEmpty = z.string().check(z.minLength(1));

export const isoDate = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/, "expected a YYYY-MM-DD date"));

export const sourceRef = z.strictObject({
  label: nonEmpty,
  url: z.url({ protocol: /^https$/ }),
  checkedOn: isoDate,
});

export const grade = z.enum(GRADES);
export const zone = z.enum(["II", "III", "IV", "V"]);
// zod 4 numbers already reject NaN and Infinity.
// zod 4 numbers already reject NaN and Infinity.
const finite = z.number();

export const gradeRow = z.strictObject({
  grade,
  proofStressMin: finite,
  proofStressMax: z.nullable(finite),
  tsYsMin: finite,
  tsMin: z.nullable(finite),
  elongationMin: finite,
  agtMin: z.nullable(finite),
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
  clause: nonEmpty,
  zones: z.array(zone).check(z.minLength(1)),
  kind: z.enum(["min", "max", "one-of", "cap-over-characteristic"]),
  value: z.union([finite, z.array(finite).check(z.minLength(1))]),
  label: nonEmpty,
  text: nonEmpty,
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
  city: nonEmpty,
  names: z.array(nonEmpty).check(z.minLength(1)),
  zone,
  z: z.number().check(z.positive()),
  source: sourceRef,
});

export const citiesFile = z.strictObject({
  table: z.string(),
  note: z.string(),
  rows: z.array(cityZone),
});

export const useLabel = z.strictObject({
  id: nonEmpty,
  label: nonEmpty,
  rcBuilding: z.boolean(),
});

export const useLabelsFile = z.strictObject({
  note: z.string(),
  labels: z.array(useLabel),
});

export const certificationOrder = z.strictObject({
  name: nonEmpty,
  soNumber: nonEmpty,
  dated: isoDate,
  scheme: z.string(),
  serial: z.int().check(z.positive()),
  standard: nonEmpty,
  minSizeMm: z.number().check(z.positive()),
  licenceCheck: z.string(),
  mark: nonEmpty,
  deferrals: z.string(),
  source: sourceRef,
  licenceSource: sourceRef,
});

export const sampleInput = z.strictObject({
  id: z.literal("clause-4-2"),
  clauseText: nonEmpty,
  siteText: nonEmpty,
  siteGloss: z.string(),
  siteLang: z.enum(["hi", "en"]),
  isSample: z.literal(true),
  note: z.optional(z.string()),
});

const year = z.int().check(z.gte(1900), z.lte(2100));

export const amendment = z.strictObject({
  no: z.int().check(z.positive()),
  issued: z.string().check(z.regex(/^\d{4}-\d{2}$/, "expected a YYYY-MM month")),
  summary: nonEmpty,
  source: sourceRef,
});

export const standardRecord = z.strictObject({
  id: z.string().check(z.regex(/^(IS|SP) \d+( \(Part \d+\))?$/, 'expected an id such as "IS 1786" or "IS 1893 (Part 1)"')),
  // 0 marks a series such as IS 228, whose parts carry their own years
  year: z.union([z.literal(0), year]),
  revision: z.string(),
  title: nonEmpty,
  shortTitle: nonEmpty,
  product: z.optional(nonEmpty),
  status: z.enum(["current", "withdrawn"]),
  committee: z.string(),
  aspect: z.string(),
  allied: z.optional(z.enum(["test-method", "supply", "use-code", "installation"])),
  editions: z.array(year),
  amendmentCount: z.int().check(z.nonnegative()),
  amendments: z.array(amendment),
  cites: z.array(z.strictObject({ id: nonEmpty, year: z.nullable(year) })),
  citedBy: z.array(nonEmpty),
  scope: nonEmpty,
  source: sourceRef,
});

/** Parses one data file, or throws "data check failed: <file> <path>: <message>" for its first problem. */
export function parseDataFile<S extends z.ZodMiniType>(schema: S, value: unknown, file: string): z.output<S> {
  const r = schema.safeParse(value);
  if (r.success) return r.data;
  const issue = r.error.issues[0];
  const at = issue.path.map((p) => (typeof p === "number" ? `[${p}]` : `.${String(p)}`)).join("");
  throw new Error(`data check failed: ${file}${at ? ` ${at.replace(/^\./, "")}` : ""}: ${issue.message}`);
}
