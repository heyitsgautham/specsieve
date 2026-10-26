// The solver. It re-reads the clause after every applied fix, works out which grades the text
// admits, checks each against the use code, names the worst case and lists the open gaps.
// Pure and synchronous, so the browser runs it live and the story module runs it at build time.
import type { Check, ClauseRequirements, Gap, Grade, RuleId, SolverState } from "../types";
import { admittedBy, agtFloor, checkAll } from "./checks";
import { QCO, findStandard, gradeRow, rule } from "./data";
import { agtCite, applyFixes, buildFixes, type Segment } from "./fixes";
import { parseClause, readRequirements } from "./parse";

export interface SolveInput {
  clauseText: string;
  useCodeApplies: boolean; // from the site walk, IS 13920 cl 1.1.1
}

export interface SolveResult extends SolverState {
  segments: Segment[];
  fixedGrade: Grade | null;
}

function requirements(text: string): ClauseRequirements | null {
  const p = parseClause(text);
  if (!p.gradePhrase || !p.cited) return null;
  return {
    grade: { base: p.gradePhrase.base, orHigher: p.gradePhrase.orHigher },
    citedYear: p.cited.year,
    ...readRequirements(text),
  };
}

const failsAny = (checks: Check[], ids: RuleId[]) => checks.some((c) => ids.includes(c.ruleId) && c.status === "fails");
const shortOf = (checks: Check[], ids: RuleId[]) => checks.some((c) => ids.includes(c.ruleId) && c.status !== "meets");

export function solve(applied: readonly string[], input: SolveInput): SolveResult {
  const { fixes, grade: fixedGrade } = buildFixes(input.clauseText);
  const { segments, text } = applyFixes(input.clauseText, fixes, applied);
  const req = requirements(text);
  const p = parseClause(text);

  const admitted = req ? admittedBy(req.grade.base, req.grade.orHigher) : [];
  const checks = req && input.useCodeApplies ? checkAll(admitted, req) : [];

  let worstCase: SolverState["worstCase"] = null;
  for (const g of admitted) {
    const failed = checks.filter((c) => c.grade === g && c.status === "fails").map((c) => c.ruleId);
    if (!failed.length) continue;
    const better =
      !worstCase ||
      failed.length > worstCase.failed.length ||
      (failed.length === worstCase.failed.length && gradeRow(g).proofStressMin > gradeRow(worstCase.grade).proofStressMin);
    if (better) worstCase = { grade: g, elongation: gradeRow(g).elongationMin, failed };
  }

  const gaps: Gap[] = [];
  // A standard outside the catalogue has no edition history to compare, so it opens no edition gap.
  const rec = p.cited ? findStandard(p.cited.id) : undefined;
  if (p.cited && rec && rec.year !== p.cited.year) {
    gaps.push({
      id: "edition",
      title: "Old edition",
      detail: `Cites ${rec.id}:${p.cited.year}. BIS replaced it in ${rec.year}, and ${rec.amendmentCount} amendments followed.`,
      cite: rec.source,
    });
  }
  if (req && input.useCodeApplies) {
    const below = admitted.filter((g) => checks.some((c) => c.grade === g && c.ruleId === "elongation-min" && c.status === "fails"));
    const notPermitted = admitted.filter((g) => checks.some((c) => c.grade === g && c.ruleId === "grade-list" && c.status === "fails"));
    if (failsAny(checks, ["elongation-min", "grade-list"])) {
      gaps.push({
        id: "grade",
        title: "Loose grade",
        detail: `Admits ${admitted.length} grades. ${below.length} sit below ${(rule("elongation-min").value as number).toFixed(1)} % elongation and ${notPermitted.length} are grades IS 13920 does not permit.`,
        cite: rule("elongation-min").source,
      });
    }
    if (shortOf(checks, ["ts-ys-min", "ts-ys-max"])) {
      gaps.push({
        id: "ratio",
        title: "Strength ratio",
        detail: `No admitted grade is held to a TS/YS ratio from ${(rule("ts-ys-min").value as number).toFixed(2)} to ${(rule("ts-ys-max").value as number).toFixed(2)}.`,
        cite: rule("ts-ys-max").source,
      });
    }
    if (shortOf(checks, ["overstrength-cap"])) {
      gaps.push({
        id: "overstrength",
        title: "Overstrength",
        detail: "Nothing caps the actual proof stress at 20 % over the grade.",
        cite: rule("overstrength-cap").source,
      });
    }
  }
  // Table 3 row (v) sets an Agt minimum only for the D and S grades, and footnote 2 tests it only
  // when the purchaser asks. A clause that admits one of them and asks for no test leaves it open.
  const agt = agtFloor(admitted);
  if (req && agt && req.agtTested === null) {
    gaps.push({
      id: "agt-test",
      title: "Ductility test",
      detail: `IS 1786 Table 3 row (v) sets a ${agt.value} % minimum elongation at maximum force for ${agt.grade}, and footnote 2 tests it only on request. This clause asks for no test.`,
      cite: agtCite(agt.grade),
    });
  }
  if (req && !req.standardMark) {
    gaps.push({
      id: "certification",
      title: "No mark",
      detail: `"${parseClause(input.clauseText).makePhrase ?? "The clause"}" names no mark. ${QCO.soNumber} requires the BIS ${QCO.mark} on IS 1786 bars of ${QCO.minSizeMm} mm and above.`,
      cite: QCO.source,
    });
  }

  return {
    clauseText: text,
    applied: [...applied],
    requirements: req ?? {
      grade: { base: "Fe 500", orHigher: false },
      citedYear: 0,
      tsYsRange: null,
      proofStressCap: null,
      agtTested: null,
      standardMark: false,
    },
    admitted,
    checks,
    worstCase,
    gaps,
    segments,
    fixedGrade,
  };
}
