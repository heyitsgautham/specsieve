// Each IS 13920 rule against Table 3 rows and clause requirements, and the grade the fix names
// for every base grade a clause can start from.
import { describe, expect, it } from "vitest";
import { RULE_ORDER, admittedBy, checkAll, checkGrade, chooseGrade, gradeRow } from "../src/core";
import { GRADES, type ClauseRequirements, type Grade } from "../src/types";

const REQ: ClauseRequirements = {
  grade: { base: "Fe 500", orHigher: false },
  citedYear: 2008,
  tsYsRange: null,
  proofStressCap: null,
  agtTested: null,
  standardMark: false,
};

describe("admittedBy", () => {
  it("'Fe 415 or higher' admits every grade in Table 3", () => {
    expect(admittedBy("Fe 415", true)).toEqual([...GRADES]);
  });

  it("'Fe 550 or higher' keeps the D grade of the same strength and drops everything weaker", () => {
    expect(admittedBy("Fe 550", true)).toEqual(["Fe 550", "Fe 550D", "Fe 600", "Fe 650", "Fe 700"]);
  });
});

describe("checkGrade", () => {
  it("reports the guaranteed value and the requirement it was held to", () => {
    expect(checkGrade(gradeRow("Fe 500"), "elongation-min", REQ)).toEqual({
      ruleId: "elongation-min",
      grade: "Fe 500",
      status: "fails",
      guaranteed: 12,
      required: ">= 14.5 %",
    });
  });

  it("lists the permitted grades by strength", () => {
    expect(checkGrade(gradeRow("Fe 550D"), "grade-list", REQ).required).toBe("one of 415, 500, 550");
  });

  it("fails the TS/YS floor when neither Table 3 nor the clause lifts it to 1.15", () => {
    const c = checkGrade(gradeRow("Fe 550D"), "ts-ys-min", REQ);
    expect(c.status).toBe("fails");
    expect(c.guaranteed).toBe(1.08);
  });

  it("never lowers a Table 3 ratio floor below what the grade already guarantees", () => {
    expect(checkGrade(gradeRow("Fe 500S"), "ts-ys-min", { ...REQ, tsYsRange: [1.15, 1.25] }).guaranteed).toBe(1.25);
  });

  it("fails the TS/YS cap when the clause allows a ratio above 1.25", () => {
    const c = checkGrade(gradeRow("Fe 500D"), "ts-ys-max", { ...REQ, tsYsRange: [1.15, 1.3] });
    expect(c.status).toBe("fails");
    expect(c.guaranteed).toBe(1.3);
  });

  it("meets the TS/YS cap when the clause bounds the ratio at 1.25", () => {
    expect(checkGrade(gradeRow("Fe 500D"), "ts-ys-max", { ...REQ, tsYsRange: [1.15, 1.25] }).status).toBe("meets");
  });

  it("leaves overstrength unguaranteed when neither Table 3 nor the clause sets a maximum", () => {
    expect(checkGrade(gradeRow("Fe 500D"), "overstrength-cap", REQ)).toMatchObject({ status: "not-guaranteed", guaranteed: null, required: "<= 600 N/mm2" });
  });

  it("takes the tighter of Table 3's maximum and the clause's cap", () => {
    const c = checkGrade(gradeRow("Fe 500S"), "overstrength-cap", { ...REQ, proofStressCap: 600 });
    expect(c.status).toBe("meets");
    expect(c.guaranteed).toBe(600);
  });

  it("treats a cap exactly at 20 percent over the grade as meeting the rule", () => {
    expect(checkGrade(gradeRow("Fe 415"), "overstrength-cap", { ...REQ, proofStressCap: 498 }).status).toBe("meets");
  });

  it("fails a clause cap above 20 percent over the grade", () => {
    expect(checkGrade(gradeRow("Fe 415"), "overstrength-cap", { ...REQ, proofStressCap: 499 }).status).toBe("fails");
  });
});

describe("checkAll", () => {
  it("checks every rule for every grade, grade by grade in RULE_ORDER", () => {
    const checks = checkAll(["Fe 500", "Fe 500D"], REQ);
    expect(checks.map((c) => [c.grade, c.ruleId])).toEqual([...RULE_ORDER.map((r) => ["Fe 500", r]), ...RULE_ORDER.map((r) => ["Fe 500D", r])]);
  });

  it("returns no checks for no grades", () => {
    expect(checkAll([], REQ)).toEqual([]);
  });
});

describe("chooseGrade", () => {
  it.each([
    ["Fe 415", "Fe 415"],
    ["Fe 415D", "Fe 415"],
    ["Fe 415S", "Fe 415"],
    ["Fe 500", "Fe 500D"],
    ["Fe 500S", "Fe 500D"],
    ["Fe 550", "Fe 550D"],
    ["Fe 550D", "Fe 550D"],
    ["Fe 600", null],
    ["Fe 650", null],
    ["Fe 700", null],
  ] as [Grade, Grade | null][])("names %s's fix grade as %s", (base, chosen) => {
    expect(chooseGrade(base)).toBe(chosen);
  });

  it("always keeps the base grade's design strength", () => {
    for (const g of GRADES) {
      const chosen = chooseGrade(g);
      if (chosen) expect(gradeRow(chosen).proofStressMin).toBe(gradeRow(g).proofStressMin);
    }
  });
});
