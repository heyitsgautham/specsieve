import { describe, expect, it } from "vitest";
import { SAMPLE } from "@specsieve/engine/core";
import { POST } from "../app/api/check/route";
import { MAX_BODY_BYTES } from "../lib/server/check";

const post = (body: unknown, headers: Record<string, string> = { "content-type": "application/json" }) =>
  POST(new Request("http://localhost:3108/api/check", { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) }));

const chennaiSchool = { city: "Chennai", use: "school" };

describe("POST /api/check on the sample clause", () => {
  it("finds what the workspace shows: 8 grades, Fe 700 worst, 6 gaps", async () => {
    const res = await post({ clauseText: SAMPLE.clauseText, site: chennaiSchool });
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBeTruthy();
    const body = await res.json();
    expect(body.admitted).toEqual(["Fe 500", "Fe 500D", "Fe 500S", "Fe 550", "Fe 550D", "Fe 600", "Fe 650", "Fe 700"]);
    expect(body.worstCase).toEqual({ grade: "Fe 700", elongation: 10, failed: ["elongation-min", "grade-list", "ts-ys-min"] });
    expect(body.gaps.map((g: { id: string }) => g.id)).toEqual(["edition", "grade", "ratio", "overstrength", "agt-test", "certification"]);
    expect(body.clause.cited).toEqual({ id: "IS 1786", year: 1985, inCatalogue: true, currentYear: 2008 });
    expect(body.site).toMatchObject({ city: "Chennai", zone: "III", z: 0.16, use: "school", useCodeApplies: true });
    expect(body.site.codes.map((c: { id: string }) => c.id)).toEqual(["IS 1893 (Part 1)", "IS 13920", "IS 456"]);
    expect(body.fixes.map((f: { id: string }) => f.id)).toEqual(["fix-edition", "fix-grade", "fix-ratio", "fix-overstrength", "fix-agt", "fix-certification"]);
  });

  it("closes every gap and leaves Fe 500D once every fix is applied, in any order", async () => {
    const all = ["fix-certification", "fix-agt", "fix-overstrength", "fix-ratio", "fix-grade", "fix-edition"];
    const body = await (await post({ clauseText: SAMPLE.clauseText, site: chennaiSchool, applied: all })).json();
    expect(body.admitted).toEqual(["Fe 500D"]);
    expect(body.gaps).toEqual([]);
    expect(body.applied).toEqual(["fix-edition", "fix-grade", "fix-ratio", "fix-overstrength", "fix-agt", "fix-certification"]);
    expect(body.clauseText).toContain("IS 1786:2008 with Amendments 1 to 4");
  });

  it("reads a Hindi city name from the site", async () => {
    const body = await (await post({ clauseText: SAMPLE.clauseText, site: { city: "चेन्नई", use: "school" } })).json();
    expect(body.site.city).toBe("Chennai");
  });

  it("runs no IS 13920 checks for a warehouse, which is not an RC building", async () => {
    const body = await (await post({ clauseText: SAMPLE.clauseText, site: { city: "Chennai", use: "warehouse" } })).json();
    expect(body.site.useCodeApplies).toBe(false);
    expect(body.checks).toEqual([]);
    expect(body.gaps.map((g: { id: string }) => g.id)).toEqual(["edition", "agt-test", "certification"]);
  });

  it("runs no IS 13920 checks in Zone II, where the code is optional", async () => {
    const body = await (await post({ clauseText: SAMPLE.clauseText, site: { zone: "II", use: "school" } })).json();
    expect(body.site).toMatchObject({ zone: "II", city: null, useCodeApplies: false });
  });

  it("checks a clause that cites a standard outside the catalogue", async () => {
    const res = await post({ clauseText: "TMT bars, Fe 500D, conforming to IS 2062:2011.", site: { zone: "IV", use: "hospital" } });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.clause.cited).toEqual({ id: "IS 2062", year: 2011, inCatalogue: false, currentYear: null });
    expect(body.admitted).toEqual(["Fe 500D"]);
    expect(body.gaps.map((g: { id: string }) => g.id)).not.toContain("edition");
  });
});

describe("POST /api/check rejects", () => {
  it("a body that is not JSON, with 415 or 400", async () => {
    expect((await post("clauseText=x", { "content-type": "text/plain" })).status).toBe(415);
    const res = await post("{not json");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("invalid_json");
  });

  it("a body over 16 KB, with 413", async () => {
    const res = await post({ clauseText: "x".repeat(MAX_BODY_BYTES) });
    expect(res.status).toBe(413);
  });

  it("a missing or empty clause, naming the field", async () => {
    for (const body of [{}, { clauseText: "   " }]) {
      const res = await post(body);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toBe("invalid_request");
      expect(json.issues[0].path).toBe("clauseText");
    }
  });

  it("an unknown key, a use label the engine lacks, or a fix id it never builds", async () => {
    const cases = [
      [{ clauseText: SAMPLE.clauseText, sites: {} }, ""],
      [{ clauseText: SAMPLE.clauseText, site: { use: "stadium" } }, "site.use"],
      [{ clauseText: SAMPLE.clauseText, applied: ["fix-everything"] }, "applied.0"],
    ] as const;
    for (const [body, path] of cases) {
      const json = await (await post(body)).json();
      expect(json.error).toBe("invalid_request");
      expect(json.issues.map((i: { path: string }) => i.path)).toContain(path || "(body)");
    }
  });

  it("both a city and a zone", async () => {
    const json = await (await post({ clauseText: SAMPLE.clauseText, site: { city: "Chennai", zone: "V" } })).json();
    expect(json.issues[0]).toEqual({ path: "site", message: "give site.city or site.zone, not both" });
  });

  it("a town the zone table lacks, with 422", async () => {
    const res = await post({ clauseText: SAMPLE.clauseText, site: { city: "Atlantis" } });
    expect(res.status).toBe(422);
    expect((await res.json()).error).toBe("unknown_city");
  });

  it("text with no grade and no cited standard, with 422", async () => {
    const res = await post({ clauseText: "Office chairs with armrests, 50 numbers." });
    expect(res.status).toBe(422);
    expect((await res.json()).error).toBe("not_a_steel_clause");
  });

  it("a fix this clause does not have, with 422", async () => {
    const res = await post({ clauseText: "TMT bars, Fe 500D, conforming to IS 1786:2008.", applied: ["fix-edition"] });
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.error).toBe("fix_not_available");
    expect(json.message).toContain("This clause has no fix-edition.");
  });
});
