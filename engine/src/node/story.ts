// Derives every story number from the engine and writes them to data/derived/stats.json,
// the single source the video, deck, README and form read. Needs match.json, not the model.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import {
  CATALOGUE,
  FIX_ORDER,
  QCO,
  SAMPLE,
  TABLE3,
  alliedRows,
  gradeRow,
  parseClause,
  readSite,
  rule,
  solve,
  standard,
  useCodeApplies,
} from "../core";
import type { ClauseAnalysis, MatchFile, StoryStats } from "../types";
import { ROOT } from "./paths";

export const DERIVED = path.join(ROOT, "data/derived");

/** Table 3 fields per grade that the data file types and the tests pin, one test each. */
export const TABLE3_FIELDS = ["proofStressMin", "proofStressMax", "tsYsMin", "tsMin", "elongationMin", "agtMin"] as const;

export function readMatch(): MatchFile {
  return JSON.parse(readFileSync(path.join(DERIVED, "match.json"), "utf8")) as MatchFile;
}

export function analyse(match: MatchFile): ClauseAnalysis {
  const p = parseClause(SAMPLE.clauseText);
  const site = readSite(SAMPLE.siteText, match.useScores);
  if (!p.cited || !p.gradePhrase || !p.sizeMm || !site.city || !site.use) throw new Error("the sample clause or site did not parse");
  const product = match.sample.hits.find((h) => h.role === "product");
  return {
    product: (product && standard(product.id).product) ?? "unknown",
    productPhrase: p.productPhrase ?? "",
    cited: p.cited,
    gradePhrase: p.gradePhrase,
    sizeMm: p.sizeMm,
    makePhrase: p.makePhrase,
    site: {
      city: site.city.city,
      zone: site.city.zone,
      z: site.city.z,
      use: site.use.label,
      useId: site.use.id,
      useScore: site.use.similarity,
      cityMatchedOn: site.matchedOn ?? "",
    },
    spans: p.spans,
  };
}

export function story(match: MatchFile): { analysis: ClauseAnalysis; stats: StoryStats } {
  const analysis = analyse(match);
  const applies = useCodeApplies(analysis.site.zone, readSite(SAMPLE.siteText, match.useScores).use);
  const input = { clauseText: SAMPLE.clauseText, useCodeApplies: applies };
  const before = solve([], input);
  const after = solve([...FIX_ORDER], input);
  if (!before.worstCase || !after.fixedGrade) throw new Error("the solver found no worst case or no fix grade");

  const fails = (ruleId: string) => before.admitted.filter((g) => before.checks.some((c) => c.grade === g && c.ruleId === ruleId && c.status === "fails")).length;
  const product = standard(analysis.cited.id);
  const allied = alliedRows(product.id);
  const productHit = match.sample.hits.find((h) => h.role === "product");

  const stats: StoryStats = {
    city: analysis.site.city,
    zone: analysis.site.zone,
    z: analysis.site.z,
    citedEdition: analysis.cited.year,
    currentEdition: product.year,
    amendmentCount: product.amendmentCount,
    gradesInStandard: TABLE3.length,
    admittedBefore: before.admitted.length,
    admittedAfter: after.admitted.length,
    belowElongation: fails("elongation-min"),
    elongationMin: rule("elongation-min").value as number,
    lowestElongationAdmitted: Math.min(...before.admitted.map((g) => gradeRow(g).elongationMin)),
    notPermittedGrades: fails("grade-list"),
    worstGrade: before.worstCase.grade,
    worstElongation: before.worstCase.elongation,
    fixedGrade: after.fixedGrade,
    lowestTsYsAdmitted: Math.min(...before.admitted.map((g) => gradeRow(g).tsYsMin)),
    fe500dTsYs: gradeRow(after.fixedGrade).tsYsMin,
    tsYsRange: after.requirements.tsYsRange ?? [0, 0],
    overstrengthCap: after.requirements.proofStressCap ?? 0,
    agtMin: after.requirements.agtTested ?? 0,
    gapsBefore: before.gaps.length,
    gapsAfter: after.gaps.length,
    alliedRows: allied.length,
    newerEditions: allied.filter((r) => r.newer).length,
    qcoName: QCO.name,
    qcoSo: QCO.soNumber,
    qcoYear: Number(QCO.dated.slice(0, 4)),
    tableValuesTested: TABLE3.length * TABLE3_FIELDS.length,
    standardsInCatalogue: CATALOGUE.length,
    siteUse: analysis.site.use,
    siteUseScore: analysis.site.useScore,
    productSimilarity: productHit?.similarity ?? 0,
  };
  return { analysis, stats };
}

const write = (name: string, value: unknown) => writeFileSync(path.join(DERIVED, name), `${JSON.stringify(value, null, 2)}\n`);

export function writeMatch(match: MatchFile) {
  mkdirSync(DERIVED, { recursive: true });
  write("match.json", match);
}

export function derive(): { stats: StoryStats } {
  const match = readMatch();
  const { analysis, stats } = story(match);
  write("analysis.json", analysis);
  write("allied.json", alliedRows(analysis.cited.id));
  write("stats.json", stats);
  return { stats };
}
