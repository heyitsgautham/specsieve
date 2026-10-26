// The allied and export stages and the closing scenes, rendered to static markup.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FIX_ORDER } from "@specsieve/engine/core";
import { AlliedTable } from "../components/AlliedTable";
import { EndCard } from "../components/EndCard";
import { ExportSheet } from "../components/ExportSheet";
import { SourceCards } from "../components/SourceCards";
import { ALLIED, SAMPLE } from "../lib/engine";
import { COMPLETE } from "../lib/scenes";

const count = (html: string, s: string) => html.split(s).length - 1;
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"');

describe("AlliedTable", () => {
  it("groups the nine allied standards under their four headings", () => {
    const t = text(renderToStaticMarkup(<AlliedTable shown={99} amber={false} />));
    expect(ALLIED).toHaveLength(9);
    for (const r of ALLIED) expect(t).toContain(r.shortTitle);
    expect(t.indexOf("IS 1599")).toBeLessThan(t.indexOf("IS 456"));
  });

  it("puts the cited year beside the latest one, a dot where IS 1786 cites none, and by part for a series", () => {
    const html = renderToStaticMarkup(<AlliedTable shown={99} amber={false} />);
    const t = text(html);
    const s228 = ALLIED.find((r) => r.id === "IS 228")!;
    expect(s228.latestYear).toBeNull();
    expect(t).toMatch(/IS 228.*by part/);
    expect(count(html, ">·</span>")).toBe(ALLIED.filter((r) => r.citedYear === null).length);
  });

  it("lights the rows cited in an older edition in amber, and counts them", () => {
    const html = renderToStaticMarkup(<AlliedTable shown={99} amber />);
    const newer = ALLIED.filter((r) => r.newer).length;
    expect(newer).toBe(2);
    expect(count(html, "font-bold text-gold")).toBe(newer);
    expect(text(html)).toContain(`${newer} cited in older editions`);
    expect(renderToStaticMarkup(<AlliedTable shown={99} amber={false} />)).not.toContain("font-bold text-gold");
  });

  it("reveals the headings and rows one at a time", () => {
    const html = renderToStaticMarkup(<AlliedTable shown={2} amber={false} />);
    // 4 headings and 9 rows, of which the first heading and first row show
    expect(count(html, "invisible")).toBe(4 + 9 - 2);
  });
});

describe("ExportSheet", () => {
  it("exports the clause as written with every gap still open before any fix", () => {
    const t = text(renderToStaticMarkup(<ExportSheet state={{ ...COMPLETE, applied: [] }} />));
    expect(t).toContain("6 gaps still open");
    expect(t).toContain(SAMPLE.clauseText);
    expect(t).toContain("No changes applied yet.");
    expect(t).toContain("As it reads now, the clause admits 8 grades, Fe 500, Fe 500D, Fe 500S, Fe 550, Fe 550D, Fe 600, Fe 650, Fe 700.");
  });

  it("lists each change with its citation once every fix applies, and says it is no certificate", () => {
    const t = text(renderToStaticMarkup(<ExportSheet state={{ ...COMPLETE, applied: [...FIX_ORDER] }} />));
    expect(t).toContain("every written check met");
    expect(t).toContain("Meets every written check. Not a compliance certificate.");
    expect(t).toMatch(/Old editionIS 1786:2008 \+ 4 Amd.*Loose gradeIS 13920 5\.3\.1\(a\)\(d\).*No markS\.O\. 3716\(E\)/);
    expect(t).toContain("As it reads now, the clause admits Fe 500D. With every fix, it admits Fe 500D only.");
  });

  it("always lists the three checks a person still owes", () => {
    const html = renderToStaticMarkup(<ExportSheet state={COMPLETE} />);
    expect(text(html)).toContain("Checks a person still owes");
    expect(html).toContain("A structural engineer confirms the frame is RC");
    expect(html).toContain("Stores checks the licence scope on BIS Care at delivery");
  });
});

describe("SourceCards", () => {
  it("shows the four sources with the Table 3 count and the model from match.json", () => {
    const t = text(renderToStaticMarkup(<SourceCards t={15} />));
    expect(t).toContain("All 66 entries typed and pinned by a test");
    expect(t).toContain("S.O. 3716(E), serial 11");
    expect(t).toContain("paraphrase-multilingual-MiniLM-L12-v2");
    expect(t).toMatch(/01.*02.*03.*04/);
  });

  it("brings the cards in one by one", () => {
    expect(count(renderToStaticMarkup(<SourceCards t={0} />), "opacity:0;transform:translateY(26px)")).toBe(4);
    expect(count(renderToStaticMarkup(<SourceCards t={15} />), "opacity:1;transform:translateY(0px)")).toBe(4);
  });
});

describe("EndCard", () => {
  it("names the product, the tagline and the honesty line", () => {
    const t = text(renderToStaticMarkup(<EndCard t={5} />));
    expect(t).toContain("SpecSieve");
    expect(t).toContain("See what your spec lets through.");
    expect(t).toContain("Working prototype on a sample tender");
  });
});
