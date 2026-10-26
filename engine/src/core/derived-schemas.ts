// Schemas for the files `pnpm engine build` writes to data/derived. The web app renders every
// number from these files, so derived.ts parses them at load: a file left stale by a change to
// the types fails on import, in the tests and in the build, instead of showing "undefined" on
// screen. Keys follow the order story.ts and match.ts write them in.
import { z } from "zod";
import { grade, sourceRef, zone } from "./schemas";

const finite = z.number().refine(Number.isFinite, "expected a finite number");
const year = z.int().min(1900).max(2100);
// Cosine similarity of normalised embeddings, so never outside -1 to 1.
const similarity = finite.min(-1).max(1);

export const matchHit = z.strictObject({
  id: z.string().min(1),
  year: z.int().nonnegative(),
  title: z.string().min(1),
  role: z.enum(["product", "use-code", "zone-code", "concrete-code", "test-method", "supply", "installation", "near-miss"]),
  similarity,
  via: z.enum(["text", "use-walk", "zone", "cites"]),
  why: z.string(),
});

export const matchResult = z.strictObject({
  model: z.string().min(1),
  inputId: z.string().min(1),
  input: z.string().min(1),
  hits: z.array(matchHit),
  outOfCatalogue: z.boolean(),
  bestSimilarity: similarity,
  threshold: similarity,
});

export const matchFile = z.strictObject({
  sample: matchResult,
  useScores: z.array(z.strictObject({ id: z.string().min(1), label: z.string().min(1), similarity })),
  probes: z.array(matchResult),
});

const offset = z.int().nonnegative();

export const clauseAnalysis = z.strictObject({
  product: z.string().min(1),
  productPhrase: z.string().min(1),
  cited: z.strictObject({ id: z.string().min(1), year }),
  gradePhrase: z.strictObject({ text: z.string().min(1), base: grade, orHigher: z.boolean() }),
  sizeMm: z.tuple([finite.positive(), finite.positive()]),
  makePhrase: z.string().nullable(),
  site: z.strictObject({
    city: z.string().min(1),
    zone,
    z: finite.positive(),
    use: z.string().min(1),
    useId: z.string().min(1),
    useScore: similarity,
    cityMatchedOn: z.string().min(1),
  }),
  spans: z.array(
    z
      .strictObject({ field: z.enum(["cited", "grade", "size", "make", "product", "insert-point"]), start: offset, end: offset })
      .refine((s) => s.end >= s.start, "a span must not end before it starts"),
  ),
});

export const alliedRow = z.strictObject({
  group: z.enum(["test-method", "supply", "use-code", "installation"]),
  id: z.string().min(1),
  title: z.string().min(1),
  shortTitle: z.string().min(1),
  citedYear: year.nullable(),
  latestYear: year.nullable(),
  newer: z.boolean(),
  edge: z.enum(["cites", "cited-by", "both"]),
  source: sourceRef,
});

export const alliedFile = z.array(alliedRow);

const count = z.int().nonnegative();

export const storyStats = z.strictObject({
  city: z.string().min(1),
  zone,
  z: finite.positive(),
  citedEdition: year,
  currentEdition: year,
  amendmentCount: count,
  gradesInStandard: count,
  admittedBefore: count,
  admittedAfter: count,
  belowElongation: count,
  elongationMin: finite,
  lowestElongationAdmitted: finite,
  notPermittedGrades: count,
  worstGrade: grade,
  worstElongation: finite,
  fixedGrade: grade,
  lowestTsYsAdmitted: finite,
  fe500dTsYs: finite,
  tsYsRange: z.tuple([finite, finite]),
  overstrengthCap: finite,
  agtMin: finite,
  gapsBefore: count,
  gapsAfter: count,
  alliedRows: count,
  newerEditions: count,
  qcoName: z.string().min(1),
  qcoSo: z.string().min(1),
  qcoYear: year,
  tableValuesTested: count,
  standardsInCatalogue: count,
  siteUse: z.string().min(1),
  siteUseScore: similarity,
  productSimilarity: similarity,
});
