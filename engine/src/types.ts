// The data contract between the engine and the web app.
// Everything under src/core is browser-safe and imports only this file and JSON from data/.

export type IsoDate = string; // "2026-10-08"

export interface SourceRef {
  label: string; // "IS 13920:2016 Amd 2, cl 5.3.1"
  url: string;
  checkedOn: IsoDate;
}

export type StandardRole =
  | "product"
  | "use-code"
  | "zone-code"
  | "concrete-code"
  | "test-method"
  | "supply"
  | "installation"
  | "near-miss";

export interface Amendment {
  no: number;
  issued: string; // "2017-03"
  summary: string;
  source: SourceRef;
}

export interface StandardRecord {
  id: string; // "IS 1786", "IS 1893 (Part 1)"
  year: number; // current edition, 0 for a series such as IS 228
  revision: string; // "Fourth Revision"
  title: string; // as BIS Know Your Standards shows it
  shortTitle: string; // our short form for tight spaces, such as the allied table
  product?: string; // short product name, product specifications only
  status: "current" | "withdrawn";
  committee: string; // "CED 54", empty when not checked
  aspect: string; // BIS "Aspect", such as "Product Specification" or "Code of Practice"
  allied?: AlliedRow["group"]; // how it sits beside IS 1786, for the allied table
  editions: number[]; // [1961, 1966, 1979, 1985, 2008]
  amendmentCount: number; // as BIS Know Your Standards counts them
  amendments: Amendment[]; // the ones we typed in detail
  cites: { id: string; year: number | null }[]; // forward edges, from the standard's clause 2
  citedBy: string[]; // reverse edges, from BIS cross-reference data, "IS 13920:2016"
  scope: string; // one or two sentences we wrote, embedded for matching
  source: SourceRef;
}

export const GRADES = [
  "Fe 415",
  "Fe 415D",
  "Fe 415S",
  "Fe 500",
  "Fe 500D",
  "Fe 500S",
  "Fe 550",
  "Fe 550D",
  "Fe 600",
  "Fe 650",
  "Fe 700",
] as const;

export type Grade = (typeof GRADES)[number];

export interface GradeRow {
  grade: Grade;
  proofStressMin: number; // N/mm2
  proofStressMax: number | null; // N/mm2, S grades only
  tsYsMin: number; // ratio
  tsMin: number | null; // N/mm2, none for the S grades
  elongationMin: number; // percent
  agtMin: number | null; // total elongation at max force, percent
  agtOnlyIfPurchaserAsks: boolean;
  source: SourceRef; // IS 1786 Table 3 as Amd 3 substituted it
}

export type Zone = "II" | "III" | "IV" | "V";

export type RuleId = "elongation-min" | "ts-ys-min" | "ts-ys-max" | "grade-list" | "overstrength-cap";

export interface UseCodeRule {
  id: RuleId;
  clause: string; // "IS 13920 cl 5.3.1(a), Amd 2"
  zones: Zone[]; // ["III", "IV", "V"]
  kind: "min" | "max" | "one-of" | "cap-over-characteristic";
  value: number | number[]; // 14.5, 1.15, 1.25, [415, 500, 550], 0.20
  label: string; // short on-screen label
  text: string; // the clause as published
  source: SourceRef;
}

export interface CityZone {
  city: string; // "Chennai"
  names: string[]; // ["Chennai", "चेन्नई"]
  zone: Zone;
  z: number; // 0.16
  source: SourceRef;
}

export interface UseLabel {
  id: string;
  label: string; // "school building"
  rcBuilding: boolean;
}

export interface CertificationOrder {
  name: string; // "Steel and Steel Products (Quality Control) Order, 2024"
  soNumber: string; // "S.O. 3716(E)"
  dated: IsoDate; // "2024-08-29"
  scheme: string;
  serial: number; // 11
  standard: string; // "IS 1786"
  minSizeMm: number; // 8
  licenceCheck: string;
  mark: string;
  deferrals: string;
  source: SourceRef;
  licenceSource: SourceRef;
}

export interface SampleInput {
  id: "clause-4-2";
  clauseText: string;
  siteText: string;
  siteGloss: string;
  siteLang: "hi" | "en";
  isSample: true; // drives the on-screen tag
}

// data/derived/analysis.json
export interface Span {
  field: "cited" | "grade" | "size" | "make" | "product" | "insert-point";
  start: number;
  end: number;
} // offsets into clauseText

export interface ClauseAnalysis {
  product: string; // "deformed steel bars"
  productPhrase: string; // "TMT bars"
  cited: { id: string; year: number }; // IS 1786, 1985
  gradePhrase: { text: string; base: Grade; orHigher: boolean };
  sizeMm: [number, number]; // [8, 25]
  makePhrase: string | null; // "of approved make"
  site: { city: string; zone: Zone; z: number; use: string; useId: string; useScore: number; cityMatchedOn: string };
  spans: Span[];
}

// data/derived/match.json
export interface MatchHit {
  id: string;
  year: number;
  title: string;
  role: StandardRole;
  similarity: number; // cosine, shown as "match 0.71", never as confidence
  via: "text" | "use-walk" | "zone" | "cites";
  why: string; // one short line
}

export interface MatchResult {
  model: string; // "Xenova/paraphrase-multilingual-MiniLM-L12-v2"
  inputId: string;
  input: string;
  hits: MatchHit[];
  outOfCatalogue: boolean;
  bestSimilarity: number;
  threshold: number;
}

export interface UseScore {
  id: string;
  label: string;
  similarity: number;
}

export interface MatchFile {
  sample: MatchResult;
  useScores: UseScore[]; // the Hindi site text against each use label
  probes: MatchResult[];
}

// engine/src/core/solve.ts, live in the browser
export type CheckStatus = "meets" | "fails" | "not-guaranteed";

export interface Check {
  ruleId: RuleId;
  grade: Grade;
  status: CheckStatus;
  guaranteed: number | null;
  required: string; // ">= 14.5 %"
}

export type GapId = "edition" | "grade" | "ratio" | "overstrength" | "agt-test" | "certification";

export interface Gap {
  id: GapId;
  title: string;
  detail: string;
  cite: SourceRef;
}

export interface Fix {
  id: string;
  gapId: GapId;
  op: "replace" | "insert";
  at: { start: number; end: number }; // offsets into the original clause
  text: string;
  label: string; // the citation chip
  cite: SourceRef;
}

export interface ClauseRequirements {
  grade: { base: Grade; orHigher: boolean };
  citedYear: number;
  tsYsRange: [number, number] | null;
  proofStressCap: number | null;
  agtTested: number | null;
  standardMark: boolean;
}

export interface SolverState {
  clauseText: string;
  applied: string[]; // fix ids, in order
  requirements: ClauseRequirements;
  admitted: Grade[];
  checks: Check[];
  worstCase: { grade: Grade; elongation: number; failed: RuleId[] } | null;
  gaps: Gap[];
}

// data/derived/allied.json
export interface AlliedRow {
  group: "test-method" | "supply" | "use-code" | "installation";
  id: string;
  title: string;
  shortTitle: string;
  citedYear: number | null; // null when IS 1786 does not cite it, or cites a series
  latestYear: number | null; // null for a series whose parts carry their own years
  newer: boolean;
  edge: "cites" | "cited-by" | "both";
  source: SourceRef;
}

// data/derived/stats.json, the single source of every spoken or filmed number
export interface StoryStats {
  city: string;
  zone: Zone;
  z: number;
  citedEdition: number;
  currentEdition: number;
  amendmentCount: number;
  gradesInStandard: number;
  admittedBefore: number;
  admittedAfter: number;
  belowElongation: number;
  elongationMin: number;
  lowestElongationAdmitted: number;
  notPermittedGrades: number;
  worstGrade: Grade;
  worstElongation: number;
  fixedGrade: Grade;
  lowestTsYsAdmitted: number;
  fe500dTsYs: number;
  tsYsRange: [number, number];
  overstrengthCap: number;
  agtMin: number;
  gapsBefore: number;
  gapsAfter: number;
  alliedRows: number;
  newerEditions: number;
  qcoName: string;
  qcoSo: string;
  qcoYear: number;
  tableValuesTested: number;
  standardsInCatalogue: number;
  siteUse: string;
  siteUseScore: number;
  productSimilarity: number;
}

declare global {
  interface Window {
    __story?: {
      advance?(ms: number): void;
      setView?(view: string, ...args: unknown[]): void; // scene ids, "01-world" to "08-end"
      summary?(): Partial<StoryStats>; // numbers on screen now
    };
  }
}
