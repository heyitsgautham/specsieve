// The fix stage rendered to static markup: the gap list, the clause with its tracked changes,
// the counters and the certification card, before and after fixes apply.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FIX_ORDER } from "@specsieve/engine/core";
import { CertCard } from "../components/CertCard";
import { ClausePane, ClauseText } from "../components/ClausePane";
import { Counters } from "../components/Counters";
import { FixList } from "../components/FixList";
import { SAMPLE } from "../lib/engine";
import { COMPLETE } from "../lib/scenes";

const count = (html: string, s: string) => html.split(s).length - 1;
const text = (html: string) => html.replace(/<[^>]+>/g, "");
const noop = () => {};

describe("FixList", () => {
  it("lists the six gaps in fix order, every one open, with Apply buttons in the app", () => {
    const html = renderToStaticMarkup(<FixList state={{ ...COMPLETE, applied: [] }} film={false} onApply={noop} onReject={noop} />);
    expect(text(html)).toMatch(/1\. Old edition.*2\. Loose grade.*3\. Strength ratio.*4\. Overstrength.*5\. Ductility test.*6\. No mark/);
    expect(count(html, 'aria-label="open"')).toBe(6);
    expect(count(html, ">Apply fix<")).toBe(6);
    expect(html).toContain(">Apply all<");
  });

  it("ticks a gap once its fix applies and offers to reject it instead", () => {
    const html = renderToStaticMarkup(<FixList state={{ ...COMPLETE, applied: ["fix-edition", "fix-grade"] }} film={false} onApply={noop} onReject={noop} />);
    expect(count(html, 'aria-label="closed"')).toBe(2);
    expect(count(html, ">Reject<")).toBe(2);
    expect(count(html, ">Apply fix<")).toBe(4);
  });

  it("drops Apply all when every gap is closed", () => {
    const html = renderToStaticMarkup(<FixList state={{ ...COMPLETE, applied: [...FIX_ORDER] }} film={false} onApply={noop} onReject={noop} />);
    expect(count(html, 'aria-label="closed"')).toBe(6);
    expect(html).not.toContain("Apply all");
  });

  it("shows no buttons and no details in film mode", () => {
    const html = renderToStaticMarkup(<FixList state={{ ...COMPLETE, applied: [] }} film onApply={noop} onReject={noop} />);
    expect(html).not.toContain("<button");
    expect(html).not.toContain("BIS replaced it in 2008");
  });

  it("explains the old edition with the year BIS replaced it", () => {
    expect(text(renderToStaticMarkup(<FixList state={{ ...COMPLETE, applied: [] }} film={false} />))).toContain(
      "Cites IS 1786:1985. BIS replaced it in 2008, and 4 amendments followed.",
    );
  });
});

describe("ClauseText", () => {
  it("prints the sample clause unchanged before any fix", () => {
    const html = renderToStaticMarkup(<ClauseText state={{ ...COMPLETE, applied: [], underline: 0 }} film={false} />);
    expect(text(html)).toBe(SAMPLE.clauseText);
    expect(html).not.toContain("trk-ins");
  });

  it("underlines the grade phrase in red pencil", () => {
    const html = renderToStaticMarkup(<ClauseText state={{ ...COMPLETE, applied: [], underline: 1 }} film={false} />);
    expect(html).toMatch(/<span style="[^"]*color:var\(--red\)[^"]*">Fe 500 grade or higher<\/span>/);
  });

  it("strikes the old year and inserts the new edition with its citation chip", () => {
    const html = renderToStaticMarkup(<ClauseText state={{ ...COMPLETE, applied: ["fix-edition"] }} film={false} onReject={noop} />);
    expect(html).toMatch(/class="trk-del[^"]*"[^>]*>1985<\/span>/);
    expect(html).toContain("2008 with Amendments 1 to 4");
    expect(html).toContain('title="The clause this change cites">IS 1786:2008 + 4 Amd</span>');
    expect(count(html, ">reject<")).toBe(1);
  });

  it("collapses the deletions and inks the insertions in its clean form", () => {
    const html = renderToStaticMarkup(<ClauseText state={{ ...COMPLETE, applied: [...FIX_ORDER], clean: true }} film />);
    expect(html).not.toContain("trk-ins");
    expect(count(html, "opacity:0;font-size:0")).toBeGreaterThan(0);
    expect(html).not.toContain(">reject<");
  });

  it("lights the licence line and adds the BIS Care chip when the allied stage glows", () => {
    const html = renderToStaticMarkup(<ClauseText state={{ ...COMPLETE, applied: [...FIX_ORDER], glow: true }} film={false} />);
    expect(html).toContain("check licence scope on BIS Care");
    expect(html).toContain("background-color:rgba(161,98,7,0.18)");
  });
});

describe("ClausePane", () => {
  it("asks for a clause until the paste starts, then tags the sample", () => {
    expect(renderToStaticMarkup(<ClausePane state={{ ...COMPLETE, clauseIn: 0 }} film={false} />)).toContain("Paste a tender clause");
    const html = renderToStaticMarkup(<ClausePane state={COMPLETE} film={false} />);
    expect(html).not.toContain("Paste a tender clause");
    expect(text(html)).toContain("Clause 4.2Sample written for this demo");
  });
});

describe("Counters", () => {
  it("shows each visible value with the one it moved from, and a dot for the hidden ones", () => {
    const html = renderToStaticMarkup(
      <Counters
        film={false}
        items={[
          { label: "Grades admitted", value: 1, from: 8, visible: true, tone: "green" },
          { label: "Below 14.5 %", value: 5, visible: true, tone: "red" },
          { label: "Open gaps", value: 6, visible: false, tone: "ink" },
        ]}
      />,
    );
    const t = text(html);
    expect(t).toContain("1Grades admittedfrom 8");
    expect(t).toContain("5Below 14.5 %");
    expect(t).toContain("·Open gaps");
    expect(html).toContain("text-green");
    expect(count(html, "opacity:0.18")).toBe(1);
  });

  it("leaves out the from line when the value has not moved", () => {
    const html = renderToStaticMarkup(<Counters film items={[{ label: "Open gaps", value: 6, from: 6, visible: true, tone: "red" }]} />);
    expect(html).not.toContain("from 6");
    expect(html).toContain("h-[58px] text-[56px]");
  });
});

describe("CertCard", () => {
  it("cites the steel QCO with its S.O. number, date, serial and the mark it requires", () => {
    const t = text(renderToStaticMarkup(<CertCard k={1} />));
    expect(t).toContain("Mandatory certification2024");
    expect(t).toContain("Steel and Steel Products (Quality Control) Order, 2024");
    expect(t).toContain("S.O. 3716(E), 29 Aug 2024");
    expect(t).toContain("Serial 11 covers IS 1786 bars and wires, 8 mm and above.");
    expect(t).toContain("Check the licence scope on BIS Care at delivery.");
  });

  it("slides in from the right as it appears", () => {
    expect(renderToStaticMarkup(<CertCard k={0} />)).toContain("opacity:0;transform:translateX(36px)");
  });
});
