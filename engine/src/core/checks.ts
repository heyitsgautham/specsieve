// Checks every grade a clause admits against the use code's limits, from the supplier's side.
// A grade "fails" a rule when the weakest bar a supplier may ship under it misses the limit.
// It is "not-guaranteed" when neither IS 1786 nor the clause bounds the value at all.
import { GRADES, type Check, type CheckStatus, type ClauseRequirements, type Grade, type GradeRow, type RuleId } from "../types";
import { TABLE3, USE_CODE, gradeRow, rule } from "./data";

export const RULE_ORDER: readonly RuleId[] = ["elongation-min", "grade-list", "ts-ys-min", "ts-ys-max", "overstrength-cap"];

export function admittedBy(base: Grade, orHigher: boolean): Grade[] {
  if (!orHigher) return [base];
  const floor = gradeRow(base).proofStressMin;
  return GRADES.filter((g) => gradeRow(g).proofStressMin >= floor);
}

const fmt = (v: number, digits: number) => v.toFixed(digits);

/**
 * The lowest total elongation at maximum force Table 3 row (v) sets among these grades, and the
 * grade that sets it. Grades with a dash in that row have no minimum and add nothing, so this is
 * null when none of them has one.
 */
export function agtFloor(grades: readonly Grade[]): { value: number; grade: Grade } | null {
  let best: { value: number; grade: Grade } | null = null;
  for (const g of grades) {
    const v = gradeRow(g).agtMin;
    if (v !== null && (best === null || v < best.value)) best = { value: v, grade: g };
  }
  return best;
}

export function checkGrade(row: GradeRow, id: RuleId, req: ClauseRequirements): Check {
  const r = rule(id);
  const out = (status: CheckStatus, guaranteed: number | null, required: string): Check => ({
    ruleId: id,
    grade: row.grade,
    status,
    guaranteed,
    required,
  });
  const value = r.value;
  switch (id) {
    case "elongation-min": {
      const need = value as number;
      const g = row.elongationMin;
      return out(g >= need ? "meets" : "fails", g, `>= ${fmt(need, 1)} %`);
    }
    case "grade-list": {
      const allowed = value as number[];
      const g = row.proofStressMin;
      return out(allowed.includes(g) ? "meets" : "fails", g, `one of ${allowed.join(", ")}`);
    }
    case "ts-ys-min": {
      const need = value as number;
      const g = Math.max(row.tsYsMin, req.tsYsRange?.[0] ?? -Infinity);
      return out(g >= need ? "meets" : "fails", g, `>= ${fmt(need, 2)}`);
    }
    case "ts-ys-max": {
      const need = value as number;
      // IS 1786 sets no upper ratio for any grade, so only the clause can bound it.
      const g = req.tsYsRange?.[1] ?? null;
      if (g === null) return out("not-guaranteed", null, `<= ${fmt(need, 2)}`);
      return out(g <= need ? "meets" : "fails", g, `<= ${fmt(need, 2)}`);
    }
    case "overstrength-cap": {
      const allowed = row.proofStressMin * (1 + (value as number));
      const bounds = [row.proofStressMax, req.proofStressCap].filter((v): v is number => v !== null);
      const g = bounds.length ? Math.min(...bounds) : null;
      const required = `<= ${Math.round(allowed)} N/mm2`;
      if (g === null) return out("not-guaranteed", null, required);
      return out(g <= allowed + 1e-9 ? "meets" : "fails", g, required);
    }
  }
}

export function checkAll(grades: Grade[], req: ClauseRequirements): Check[] {
  return grades.flatMap((g) => RULE_ORDER.map((id) => checkGrade(gradeRow(g), id, req)));
}

const NO_REQ: ClauseRequirements = {
  grade: { base: "Fe 500", orHigher: false },
  citedYear: 0,
  tsYsRange: null,
  proofStressCap: null,
  agtTested: null,
  standardMark: false,
};

/**
 * The grade the fix names: same design strength as the clause's base grade, guaranteed to meet the
 * elongation and grade-list rules, with a TS/YS floor below the use code's cap so the range is
 * reachable, and no maximum proof stress above the overstrength cap.
 */
export function chooseGrade(base: Grade): Grade | null {
  const strength = gradeRow(base).proofStressMin;
  const cap = rule("ts-ys-max").value as number;
  for (const row of TABLE3) {
    if (row.proofStressMin !== strength) continue;
    const st = (id: RuleId) => checkGrade(row, id, NO_REQ).status;
    if (st("elongation-min") !== "meets" || st("grade-list") !== "meets") continue;
    if (row.tsYsMin >= cap) continue;
    if (st("overstrength-cap") === "fails") continue;
    return row.grade;
  }
  return null;
}

export const USE_CODE_ID = USE_CODE.standard;
