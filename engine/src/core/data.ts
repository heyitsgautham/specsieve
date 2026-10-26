// Loads the typed data files once and checks their shape at the boundary,
// so a typo in a JSON file fails loudly instead of skewing a count.
import table3Json from "../../../data/tables/is1786-table3.json";
import rulesJson from "../../../data/tables/is13920-rules.json";
import citiesJson from "../../../data/tables/is1893-cities.json";
import useLabelsJson from "../../../data/tables/use-labels.json";
import qcoJson from "../../../data/orders/steel-qco-2024.json";
import sampleJson from "../../../data/samples/clause-4-2.json";
import s1786 from "../../../data/standards/is-1786.json";
import s13920 from "../../../data/standards/is-13920.json";
import s1893p1 from "../../../data/standards/is-1893-part-1.json";
import s1893p3 from "../../../data/standards/is-1893-part-3.json";
import s456 from "../../../data/standards/is-456.json";
import s1608 from "../../../data/standards/is-1608-part-1.json";
import s1599 from "../../../data/standards/is-1599.json";
import s228 from "../../../data/standards/is-228.json";
import s1387 from "../../../data/standards/is-1387.json";
import s2770 from "../../../data/standards/is-2770-part-1.json";
import s9417 from "../../../data/standards/is-9417.json";
import s2502 from "../../../data/standards/is-2502.json";
import s13620 from "../../../data/standards/is-13620.json";
import s16172 from "../../../data/standards/is-16172.json";
import s16651 from "../../../data/standards/is-16651.json";
import s19068 from "../../../data/standards/is-19068.json";
import s383 from "../../../data/standards/is-383.json";
import {
  GRADES,
  type CertificationOrder,
  type CityZone,
  type Grade,
  type GradeRow,
  type SampleInput,
  type StandardRecord,
  type UseCodeRule,
  type UseLabel,
} from "../types";
import { certificationOrder, citiesFile, parseDataFile, rulesFile, sampleInput, standardRecord, table3File, useLabelsFile } from "./schemas";

function fail(what: string): never {
  throw new Error(`data check failed: ${what}`);
}

const table3 = parseDataFile(table3File, table3Json, "is1786-table3.json");

export const TABLE3: readonly GradeRow[] = table3.rows;
if (TABLE3.map((r) => r.grade).join() !== GRADES.join()) fail("Table 3 must hold one row per grade, in the order GRADES lists them");

export const TABLE3_NOTES: readonly string[] = table3.notes;

export function gradeRow(g: Grade): GradeRow {
  return TABLE3.find((r) => r.grade === g) ?? fail(`no Table 3 row for ${g}`);
}

const rules = parseDataFile(rulesFile, rulesJson, "is13920-rules.json");

export const USE_CODE = rules;

export function rule(id: UseCodeRule["id"]): UseCodeRule {
  return USE_CODE.rules.find((r) => r.id === id) ?? fail(`no rule ${id}`);
}

export const CITIES: readonly CityZone[] = parseDataFile(citiesFile, citiesJson, "is1893-cities.json").rows;

export const USE_LABELS: readonly UseLabel[] = parseDataFile(useLabelsFile, useLabelsJson, "use-labels.json").labels;

export const QCO: CertificationOrder = parseDataFile(certificationOrder, qcoJson, "steel-qco-2024.json");

export const SAMPLE: SampleInput = parseDataFile(sampleInput, sampleJson, "clause-4-2.json");

const STANDARD_FILES: Record<string, unknown> = {
  "is-1786.json": s1786,
  "is-13920.json": s13920,
  "is-1893-part-1.json": s1893p1,
  "is-1893-part-3.json": s1893p3,
  "is-456.json": s456,
  "is-1608-part-1.json": s1608,
  "is-1599.json": s1599,
  "is-228.json": s228,
  "is-1387.json": s1387,
  "is-2770-part-1.json": s2770,
  "is-9417.json": s9417,
  "is-2502.json": s2502,
  "is-13620.json": s13620,
  "is-16172.json": s16172,
  "is-16651.json": s16651,
  "is-19068.json": s19068,
  "is-383.json": s383,
};

export const CATALOGUE: readonly StandardRecord[] = Object.entries(STANDARD_FILES).map(([file, json]) => parseDataFile(standardRecord, json, file));

/** The catalogue record for an id, or undefined for a standard the catalogue does not hold. */
export function findStandard(id: string): StandardRecord | undefined {
  return CATALOGUE.find((s) => s.id === id);
}

export function standard(id: string): StandardRecord {
  return CATALOGUE.find((s) => s.id === id) ?? fail(`no catalogue record for ${id}`);
}
