// One test per IS 1786 Table 3 entry, as Amendment No. 3 (March 2017) substituted the table.
// The expected values are typed here a second time from the amendment's page 2, independently
// of data/tables/is1786-table3.json, so a slip in either copy fails a named test.
import { describe, expect, it } from "vitest";
import { TABLE3, gradeRow } from "../src/core";
import { TABLE3_FIELDS } from "../src/node/story";
import stats from "../../data/derived/stats.json";
import type { Grade } from "../src/types";

type Row = [Grade, number, number | null, number, number | null, number, number | null];
// grade, (i) proof stress min, (ii) proof stress max, (iii) TS/YS min, (iii) TS min, (iv) elongation min, (v) Agt min
const EXPECTED: Row[] = [
  ["Fe 415", 415.0, null, 1.1, 485, 14.5, null],
  ["Fe 415D", 415.0, null, 1.12, 500, 18.0, 5],
  ["Fe 415S", 415.0, 540.0, 1.25, null, 18.0, 8],
  ["Fe 500", 500.0, null, 1.08, 545, 12.0, null],
  ["Fe 500D", 500.0, null, 1.1, 565, 16.0, 5],
  ["Fe 500S", 500.0, 650.0, 1.25, null, 16.0, 8],
  ["Fe 550", 550.0, null, 1.06, 585, 10.0, null],
  ["Fe 550D", 550.0, null, 1.08, 600, 14.5, 5],
  ["Fe 600", 600.0, null, 1.06, 660, 10.0, null],
  ["Fe 650", 650.0, null, 1.06, 700, 10.0, null],
  ["Fe 700", 700.0, null, 1.06, 770, 10.0, null],
];

const ROW_LABEL: Record<(typeof TABLE3_FIELDS)[number], string> = {
  proofStressMin: "(i) 0.2 percent proof stress, Min",
  proofStressMax: "(ii) 0.2 percent proof stress, Max",
  tsYsMin: "(iii) TS/YS ratio",
  tsMin: "(iii) TS not less than",
  elongationMin: "(iv) elongation, Min",
  agtMin: "(v) total elongation at maximum force, Min",
};

const cases = EXPECTED.flatMap(([grade, ...values]) =>
  TABLE3_FIELDS.map((field, i) => ({ grade, field, value: values[i], name: `IS 1786 Table 3 Amd 3, ${grade}, ${ROW_LABEL[field]} = ${values[i] ?? "none"}` })),
);

describe("IS 1786:2008 Table 3 as Amendment 3 substituted it", () => {
  it.each(cases)("$name", ({ grade, field, value }) => {
    expect(gradeRow(grade)[field]).toBe(value);
  });

  it("holds one row for each of the 11 grades in clause 1.1", () => {
    expect(TABLE3.map((r) => r.grade)).toEqual(EXPECTED.map((r) => r[0]));
  });

  it("marks Agt as tested only when the purchaser asks, as footnote 2 says", () => {
    for (const r of TABLE3) expect(r.agtOnlyIfPurchaserAsks).toBe(r.agtMin !== null);
  });

  it("pins exactly as many entries as stats.json says the video claims", () => {
    expect(cases.length).toBe(stats.tableValuesTested);
  });
});
