// The schemas data.ts parses every hand-typed file through: what they accept, and the file and
// field they name when an edit breaks one.
import { describe, expect, it } from "vitest";
import table3Json from "../../data/tables/is1786-table3.json";
import rulesJson from "../../data/tables/is13920-rules.json";
import citiesJson from "../../data/tables/is1893-cities.json";
import qcoJson from "../../data/orders/steel-qco-2024.json";
import sampleJson from "../../data/samples/clause-4-2.json";
import s1786 from "../../data/standards/is-1786.json";
import s228 from "../../data/standards/is-228.json";
import { certificationOrder, citiesFile, parseDataFile, rulesFile, sampleInput, standardRecord, table3File } from "../src/core/schemas";

// A deep copy to break, so one test's edit never leaks into the next.
const copy = <T>(v: T): T => structuredClone(v);

describe("Table 3", () => {
  it("accepts the committed table and keeps its keys in file order", () => {
    const t = parseDataFile(table3File, table3Json, "is1786-table3.json");
    expect(t.rows).toHaveLength(11);
    expect(Object.keys(t.rows[0])).toEqual(Object.keys(table3Json.rows[0]));
    expect(JSON.stringify(t)).toBe(JSON.stringify(table3Json));
  });

  it("names the row and field of a grade it does not know", () => {
    const bad = copy(table3Json);
    (bad.rows[2] as { grade: string }).grade = "Fe 250";
    expect(() => parseDataFile(table3File, bad, "is1786-table3.json")).toThrow(/^data check failed: is1786-table3\.json rows\[2\]\.grade: /);
  });

  it("rejects a misspelt key instead of dropping it", () => {
    const bad = copy(table3Json) as { rows: Record<string, unknown>[] };
    bad.rows[0].elongationMn = 14.5;
    expect(() => parseDataFile(table3File, bad, "is1786-table3.json")).toThrow(/rows\[0\]: Unrecognized key: "elongationMn"/);
  });

  it("rejects a value typed as text", () => {
    const bad = copy(table3Json) as { rows: Record<string, unknown>[] };
    bad.rows[4].elongationMin = "16";
    expect(() => parseDataFile(table3File, bad, "is1786-table3.json")).toThrow(/rows\[4\]\.elongationMin: /);
  });

  it("allows a null Agt minimum but not a missing one", () => {
    const bad = copy(table3Json) as { rows: Record<string, unknown>[] };
    expect(bad.rows[0].agtMin).toBeNull();
    delete bad.rows[0].agtMin;
    expect(() => parseDataFile(table3File, bad, "is1786-table3.json")).toThrow(/rows\[0\]\.agtMin: /);
  });
});

describe("sources", () => {
  it("needs an https link on every source", () => {
    const bad = copy(table3Json);
    bad.rows[0].source.url = "http://archive.org/details/gov.in.is.1786.2008";
    expect(() => parseDataFile(table3File, bad, "is1786-table3.json")).toThrow(/rows\[0\]\.source\.url: /);
  });

  it("needs a YYYY-MM-DD checked-on date", () => {
    const bad = copy(qcoJson);
    bad.source.checkedOn = "8 Oct 2026";
    expect(() => parseDataFile(certificationOrder, bad, "steel-qco-2024.json")).toThrow(
      "data check failed: steel-qco-2024.json source.checkedOn: expected a YYYY-MM-DD date",
    );
  });
});

describe("rules and cities", () => {
  it("accepts the committed rules and cities", () => {
    expect(parseDataFile(rulesFile, rulesJson, "is13920-rules.json").rules).toHaveLength(5);
    expect(parseDataFile(citiesFile, citiesJson, "is1893-cities.json").rows.length).toBeGreaterThan(0);
  });

  it("rejects a zone IS 1893 does not define", () => {
    const bad = copy(citiesJson);
    bad.rows[0].zone = "VI";
    expect(() => parseDataFile(citiesFile, bad, "is1893-cities.json")).toThrow(/rows\[0\]\.zone: /);
  });

  it("rejects a rule kind the checks cannot apply", () => {
    const bad = copy(rulesJson);
    bad.rules[1].kind = "between";
    expect(() => parseDataFile(rulesFile, bad, "is13920-rules.json")).toThrow(/rules\[1\]\.kind: /);
  });

  it("rejects a rule with no zones", () => {
    const bad = copy(rulesJson);
    bad.rules[0].zones = [];
    expect(() => parseDataFile(rulesFile, bad, "is13920-rules.json")).toThrow(/rules\[0\]\.zones: /);
  });
});

describe("standards", () => {
  it("accepts a Part number in the id and year 0 for a series", () => {
    expect(parseDataFile(standardRecord, s1786, "is-1786.json").id).toBe("IS 1786");
    expect(parseDataFile(standardRecord, s228, "is-228.json").year).toBe(0);
    expect(parseDataFile(standardRecord, { ...s1786, id: "IS 1893 (Part 1)" }, "x.json").id).toBe("IS 1893 (Part 1)");
  });

  it("rejects an id without the space BIS writes", () => {
    expect(() => parseDataFile(standardRecord, { ...s1786, id: "IS1786" }, "is-1786.json")).toThrow(
      'data check failed: is-1786.json id: expected an id such as "IS 1786" or "IS 1893 (Part 1)"',
    );
  });

  it("rejects an edition year out of range", () => {
    expect(() => parseDataFile(standardRecord, { ...s1786, editions: [1961, 208] }, "is-1786.json")).toThrow(/editions\[1\]: /);
  });

  it("rejects an amendment issued as a full date", () => {
    const bad = copy(s1786);
    bad.amendments[0].issued = "2012-11-01";
    expect(() => parseDataFile(standardRecord, bad, "is-1786.json")).toThrow(/amendments\[0\]\.issued: expected a YYYY-MM month/);
  });
});

describe("the sample", () => {
  it("must stay flagged as a sample", () => {
    expect(() => parseDataFile(sampleInput, { ...sampleJson, isSample: false }, "clause-4-2.json")).toThrow(/isSample: /);
  });

  it("names the file when the top level is not an object", () => {
    expect(() => parseDataFile(sampleInput, null, "clause-4-2.json")).toThrow(/^data check failed: clause-4-2\.json: /);
  });
});
