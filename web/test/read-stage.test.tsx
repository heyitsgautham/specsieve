// The read stage's panels rendered to static markup: what the parser read, the site reading,
// the edition timeline and the ranked standards, each showing only what its state reveals.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EditionTimeline } from "../components/EditionTimeline";
import { MatchList } from "../components/MatchList";
import { ParsePanel } from "../components/ParsePanel";
import { ReadingChips, SiteField } from "../components/SiteField";
import { MATCH, SAMPLE } from "../lib/engine";
import { COMPLETE } from "../lib/scenes";

const count = (html: string, s: string) => html.split(s).length - 1;
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'");

describe("ParsePanel", () => {
  it("shows the four fields the parser read from the sample clause", () => {
    const t = text(renderToStaticMarkup(<ParsePanel shown={4} />));
    expect(t).toContain("GradeFe 500 or higher, open-ended");
    expect(t).toContain("StandardIS 1786:1985");
    expect(t).toContain("Sizes8 mm to 25 mm");
    expect(t).toContain("Makeof approved make, no mark named");
  });

  it("hides the rows not yet revealed but keeps their space", () => {
    const html = renderToStaticMarkup(<ParsePanel shown={1} />);
    expect(count(html, "[&amp;&gt;*]:invisible")).toBe(3);
    expect(text(html)).toContain("IS 1786:1985");
  });

  it("marks the open-ended grade, the old edition and the missing mark in red, and the sizes in ink", () => {
    const html = renderToStaticMarkup(<ParsePanel shown={4} />);
    expect(count(html, "font-mono text-[15px] text-red")).toBe(3);
    expect(count(html, "font-mono text-[15px] text-ink")).toBe(1);
  });
});

describe("SiteField and its reading chips", () => {
  it("reads the product, the use with its match score, the city with the Hindi name it matched, and the zone", () => {
    const t = text(renderToStaticMarkup(<ReadingChips shown={4} />));
    expect(t).toContain("Productdeformed steel bars");
    expect(t).toContain("Useschool building match 0.79");
    expect(t).toContain("CityChennai चेन्नई");
    expect(t).toContain("Zone IIIZ = 0.16");
  });

  it("keeps unrevealed chips invisible", () => {
    expect(count(renderToStaticMarkup(<ReadingChips shown={1} />), "invisible")).toBe(3);
  });

  it("types the site text character by character with a caret while typing", () => {
    const html = renderToStaticMarkup(<SiteField state={{ ...COMPLETE, siteChars: 5 }} compact={false} />);
    expect(html).toContain(SAMPLE.siteText.slice(0, 5));
    expect(html).not.toContain(SAMPLE.siteText);
    expect(html).toContain("caret 1s steps(1) infinite");
  });

  it("shows the prompt before typing starts and drops the caret once done", () => {
    expect(renderToStaticMarkup(<SiteField state={{ ...COMPLETE, siteChars: 0 }} compact={false} />)).toContain("Where is it going, what is it for");
    const done = renderToStaticMarkup(<SiteField state={COMPLETE} compact={false} />);
    expect(done).toContain(SAMPLE.siteText);
    expect(done).not.toContain("caret 1s");
  });

  it("moves the site text into the header in its compact form", () => {
    const html = renderToStaticMarkup(<SiteField state={COMPLETE} compact />);
    expect(html).toContain(`<span class="font-deva text-[17px] text-ink">${SAMPLE.siteText}</span>`);
    expect(html).not.toContain("any language");
  });
});

describe("EditionTimeline", () => {
  it("lists the five editions and four amendments of IS 1786 in order", () => {
    const html = renderToStaticMarkup(<EditionTimeline k={1} />);
    expect(count(html, "<li ")).toBe(9);
    const t = text(html);
    expect(t).toMatch(/1961First published.*1966First revision.*1979Second revision.*1985Third revisioncited.*2008Fourth revisioncurrent/);
    expect(t).toMatch(/Nov 2012Amendment 1.*Jul 2013Amendment 2.*Mar 2017Amendment 311 grades.*Jul 2019Amendment 4/);
  });

  it("names the committee and fades every row before it is revealed", () => {
    const html = renderToStaticMarkup(<EditionTimeline k={0} />);
    expect(text(html)).toContain("IS 1786 editionsCED 54");
    expect(count(html, "opacity:0.18")).toBe(9);
  });
});

describe("MatchList", () => {
  const all = MATCH.sample.hits.length;

  it("draws a skeleton for every row before any hit is revealed", () => {
    const html = renderToStaticMarkup(<MatchList shown={0} pulseHit={null} editionChip={0} />);
    expect(text(html)).not.toContain("IS 1786:2008");
    expect(count(html, "rounded bg-rule/70")).toBe(all);
  });

  it("scores the hits similarity chose and says why the walk added the others", () => {
    const t = text(renderToStaticMarkup(<MatchList shown={all} pulseHit={null} editionChip={0} />));
    expect(t).toContain("IS 1786:2008ProductHigh Strength Deformed Steel Bars");
    expect(t).toContain("match 0.72");
    expect(t).toContain("IS 13920:2016Use code");
    expect(t).toContain("from the use, not the text");
    expect(t).toContain("from the city");
    expect(t).toContain("cited by IS 13920");
    expect(t).toContain("17 in catalogue");
  });

  it("lists the near misses by short title under their own heading", () => {
    const html = renderToStaticMarkup(<MatchList shown={all} pulseHit={null} editionChip={0} />);
    expect(text(html)).toContain("IS 16651:2017Stainless steel reinforcing barsmatch 0.56");
    const main = MATCH.sample.hits.filter((h) => h.role !== "near-miss").length;
    expect(renderToStaticMarkup(<MatchList shown={main} pulseHit={null} editionChip={0} />)).toContain("mb-1 mt-3 flex items-center gap-3 invisible");
  });

  it("pulses the named hit and shows the edition chip on the product row", () => {
    const html = renderToStaticMarkup(<MatchList shown={all} pulseHit="IS 13920" editionChip={1} />);
    expect(count(html, "border-blue/40")).toBe(1);
    expect(text(html)).toContain("cited 1985·current 2008·4 amendments");
  });
});
