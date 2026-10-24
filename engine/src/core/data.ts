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
  type Zone,
} from "../types";

const ZONES: readonly Zone[] = ["II", "III", "IV", "V"];

function fail(what: string): never {
  throw new Error(`data check failed: ${what}`);
}

function isGrade(g: unknown): g is Grade {
  return typeof g === "string" && (GRADES as readonly string[]).includes(g);
}

function isZone(z: unknown): z is Zone {
  return typeof z === "string" && (ZONES as readonly string[]).includes(z);
}

const num = (v: unknown, what: string): number => (typeof v === "number" && Number.isFinite(v) ? v : fail(what));
const numOrNull = (v: unknown, what: string): number | null => (v === null ? null : num(v, what));

export const TABLE3: readonly GradeRow[] = table3Json.rows.map((r) => {
  if (!isGrade(r.grade)) fail(`unknown grade ${r.grade}`);
  return {
    grade: r.grade,
    proofStressMin: num(r.proofStressMin, `${r.grade} proofStressMin`),
    proofStressMax: numOrNull(r.proofStressMax, `${r.grade} proofStressMax`),
    tsYsMin: num(r.tsYsMin, `${r.grade} tsYsMin`),
    tsMin: numOrNull(r.tsMin, `${r.grade} tsMin`),
    elongationMin: num(r.elongationMin, `${r.grade} elongationMin`),
    agtMin: numOrNull(r.agtMin, `${r.grade} agtMin`),
    agtOnlyIfPurchaserAsks: Boolean(r.agtOnlyIfPurchaserAsks),
    source: r.source,
  };
});
if (TABLE3.length !== GRADES.length) fail("Table 3 must hold one row per grade");

export const TABLE3_NOTES: readonly string[] = table3Json.notes;

export function gradeRow(g: Grade): GradeRow {
  return TABLE3.find((r) => r.grade === g) ?? fail(`no Table 3 row for ${g}`);
}

export const USE_CODE = {
  standard: rulesJson.standard,
  scope: {
    ...rulesJson.scope,
    mandatoryZones: rulesJson.scope.mandatoryZones.map((z) => (isZone(z) ? z : fail(`zone ${z}`))),
    optionalZones: rulesJson.scope.optionalZones.map((z) => (isZone(z) ? z : fail(`zone ${z}`))),
  },
  rules: rulesJson.rules.map((r): UseCodeRule => ({
    ...r,
    id: r.id as UseCodeRule["id"],
    kind: r.kind as UseCodeRule["kind"],
    zones: r.zones.map((z) => (isZone(z) ? z : fail(`zone ${z}`))),
  })),
};

export function rule(id: UseCodeRule["id"]): UseCodeRule {
  return USE_CODE.rules.find((r) => r.id === id) ?? fail(`no rule ${id}`);
}

export const CITIES: readonly CityZone[] = citiesJson.rows.map((c) => ({
  ...c,
  zone: isZone(c.zone) ? c.zone : fail(`zone for ${c.city}`),
  z: num(c.z, `z for ${c.city}`),
}));

export const USE_LABELS: readonly UseLabel[] = useLabelsJson.labels;

export const QCO: CertificationOrder = qcoJson;

export const SAMPLE: SampleInput = {
  ...sampleJson,
  id: sampleJson.id === "clause-4-2" ? "clause-4-2" : fail("sample id"),
  siteLang: sampleJson.siteLang === "hi" ? "hi" : "en",
  isSample: true,
};

function std(s: unknown): StandardRecord {
  const r = s as StandardRecord;
  if (!/^(IS|SP) \d+/.test(r.id)) fail(`standard id ${r.id}`);
  if (r.status !== "current" && r.status !== "withdrawn") fail(`status of ${r.id}`);
  if (!r.source?.url || !r.source?.checkedOn) fail(`source of ${r.id}`);
  return r;
}

export const CATALOGUE: readonly StandardRecord[] = [
  s1786,
  s13920,
  s1893p1,
  s1893p3,
  s456,
  s1608,
  s1599,
  s228,
  s1387,
  s2770,
  s9417,
  s2502,
  s13620,
  s16172,
  s16651,
  s19068,
  s383,
].map(std);

export function standard(id: string): StandardRecord {
  return CATALOGUE.find((s) => s.id === id) ?? fail(`no catalogue record for ${id}`);
}
