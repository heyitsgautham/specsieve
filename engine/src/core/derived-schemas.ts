// Schemas for the files `pnpm engine build` writes to data/derived. The web app renders every
// number from these files, so derived.ts parses them at load: a file left stale by a change to
// the types fails on import, in the tests and in the build, instead of showing "undefined" on
// screen. Keys follow the order story.ts and match.ts write them in.
import { z } from "zod/mini";
import { grade, nonEmpty, sourceRef, zone } from "./schemas";

// zod 4 numbers already reject NaN and Infinity.
const finite = z.number();
const year = z.int().check(z.gte(1900), z.lte(2100));
// Cosine similarity of normalised embeddings, so never outside -1 to 1.
const similarity = z.number().check(z.gte(-1), z.lte(1));

export const matchHit = z.strictObject({
  id: nonEmpty,
  year: z.int().check(z.nonnegative()),
  title: nonEmpty,
  role: z.enum(["product", "use-code", "zone-code", "concrete-code", "test-method", "supply", "installation", "near-miss"]),
  similarity,
  via: z.enum(["text", "use-walk", "zone", "cites"]),
  why: z.string(),
});

export const matchResult = z.strictObject({
  model: nonEmpty,
  inputId: nonEmpty,
  input: nonEmpty,
  hits: z.array(matchHit),
  outOfCatalogue: z.boolean(),
  bestSimilarity: similarity,
  threshold: similarity,
});

export const matchFile = z.strictObject({
  sample: matchResult,
  useScores: z.array(z.strictObject({ id: nonEmpty, label: nonEmpty, similarity })),
  probes: z.array(matchResult),
});

const offset = z.int().check(z.nonnegative());

export const clauseAnalysis = z.strictObject({
  product: nonEmpty,
  productPhrase: nonEmpty,
  cited: z.strictObject({ id: nonEmpty, year }),
  gradePhrase: z.strictObject({ text: nonEmpty, base: grade, orHigher: z.boolean() }),
  sizeMm: z.tuple([z.number().check(z.positive()), z.number().check(z.positive())]),
  makePhrase: z.nullable(z.string()),
  site: z.strictObject({
    city: nonEmpty,
    zone,
    z: z.number().check(z.positive()),
    use: nonEmpty,
    useId: nonEmpty,
    useScore: similarity,
    cityMatchedOn: nonEmpty,
  }),
  spans: z.array(
    z
      .strictObject({ field: z.enum(["cited", "grade", "size", "make", "product", "insert-point"]), start: offset, end: offset })
      .check(z.refine((s) => s.end >= s.start, "a span must not end before it starts")),
  ),
});

export const alliedRow = z.strictObject({
  group: z.enum(["test-method", "supply", "use-code", "installation"]),
  id: nonEmpty,
  title: nonEmpty,
  shortTitle: nonEmpty,
  citedYear: z.nullable(year),
  latestYear: z.nullable(year),
  newer: z.boolean(),
  edge: z.enum(["cites", "cited-by", "both"]),
  source: sourceRef,
});

export const alliedFile = z.array(alliedRow);

const count = z.int().check(z.nonnegative());

export const storyStats = z.strictObject({
  city: nonEmpty,
  zone,
  z: z.number().check(z.positive()),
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
  qcoName: nonEmpty,
  qcoSo: nonEmpty,
  qcoYear: year,
  tableValuesTested: count,
  standardsInCatalogue: count,
  siteUse: nonEmpty,
  siteUseScore: similarity,
  productSimilarity: similarity,
});
