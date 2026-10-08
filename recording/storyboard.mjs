// The film, scene by scene, for recording/record.mjs. Every number in a voice line or a screen
// note comes from data/derived/stats.json or analysis.json through a template string, so the
// video says what the engine computed. Each scene opens on its own deep link, so `--only <id>`
// works. The recorder adds ?film=1 to every link, which shows the story views.
import { readFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`../data/derived/${f}`, import.meta.url), "utf8"));
const S = read("stats.json");
const A = read("analysis.json");

const ZONE_WORDS = { II: "two", III: "three", IV: "four", V: "five" };
const zone = ZONE_WORDS[S.zone];
const grade = A.gradePhrase.base; // "Fe 500"
const use = S.siteUse.replace(/ building$/, ""); // "school"
const open = (id) => async (ctx) => {
  await ctx.goto(`/?view=${id}`);
  await ctx.hideCursor();
};

export default {
  url: "http://localhost:3108",
  fps: 30,
  viewport: { width: 1600, height: 900, scale: 1.2 },
  title: "SpecSieve demo",
  leadIn: 0.3,
  clockStart: "2026-10-08T10:00:00",
  maxWords: 60,
  say: [
    ["SpecSieve", "spec sieve"],
    ["IS 13920", "I S thirteen nine twenty"],
    ["IS 1786", "I S seventeen eighty-six"],
    ["Fe 500D", "F E five hundred D"],
    [grade, "F E five hundred"],
    [String(S.elongationMin), "fourteen point five"],
    [String(S.citedEdition), "nineteen eighty-five"],
    [String(S.qcoYear), "twenty twenty-four"],
    [String(S.tableValuesTested), "sixty-six"],
    ["Table 3", "table three"],
    ["Zone III", "zone three"],
    ["BIS", "B I S"],
  ],
  scenes: [
    {
      id: "01-world",
      name: "The world",
      duration: 15,
      screen: `A three-storey RC school block in 3D, with a chip "${S.city} · Zone ${S.zone} · Z = ${S.z.toFixed(2)}". It assembles floor by floor, sways in an earthquake with the top floor moving most, then the camera opens one ground-floor column and pulls one bar until it necks and snaps under "elongation". The tender line slides up.`,
      line: `A new ${use} in ${S.city}, seismic zone ${zone}. In an earthquake, its column steel must stretch before it snaps. One tender line buys that steel.`,
      enter: open("01-world"),
    },
    {
      id: "02-today",
      name: "How it is done today",
      duration: 13,
      screen: `An earlier tender and the new school block's tender side by side. Clause 4.2 lifts off the old sheet and lands on the new one, a stamp reads "Copied from an earlier tender", and a red pencil circles "${S.citedEdition}" and underlines "${A.gradePhrase.text}".`,
      line: `The officer copies it from an old tender. It asks for ${grade} or higher, and cites the ${S.citedEdition} edition.`,
      enter: open("02-today"),
    },
    {
      id: "03-read",
      name: "SpecSieve reads it",
      duration: 14,
      screen: `The Hindi site text types out, chips for ${S.siteUse}, ${S.city} and Zone ${S.zone} fly to a seismic zone scale, ${S.city} drops onto Zone ${S.zone}, the earthquake code's bracket draws over III to V, and the IS 13920 card stamps down, found from the use, not the text.`,
      line: `SpecSieve reads the site, typed in Hindi. A ${use} in zone ${zone} falls under the earthquake code, IS 13920.`,
      enter: open("03-read"),
    },
    {
      id: "04-hero",
      name: "The supplier's view",
      duration: 22,
      screen: `${S.gradesInStandard} IS 1786 grades drop onto a sieve labelled "${A.gradePhrase.text}" and ${S.admittedBefore} fall through. The ${S.admittedBefore} bars are pulled to the stretch each guarantees against the ${S.elongationMin} % line, ${S.belowElongation} stop short and turn red, and ${S.worstGrade} lifts out: ${S.worstElongation.toFixed(1)} %, passes the tender, fails IS 13920.`,
      line: `Here's what suppliers can ship. ${grade} or higher lets in ${S.admittedBefore} grades. The earthquake code asks for ${S.elongationMin} percent stretch. ${S.belowElongation} of the ${S.admittedBefore} don't promise it. Higher grades are stronger, but stretch less.`,
      enter: open("04-hero"),
    },
    {
      id: "05-fix",
      name: "The fix pass",
      duration: 21,
      screen: `Six gaps tick from red to green, each with its source. At the grade fix the sieve tightens to ${S.fixedGrade}, ${S.admittedBefore - S.admittedAfter} bars drop away and ${S.fixedGrade} stretches past the ${S.elongationMin} % line in green. Counters roll ${S.admittedBefore} to ${S.admittedAfter} grades and ${S.gapsBefore} to ${S.gapsAfter} gaps.`,
      line: `SpecSieve rewrites the line, one fix per gap, each citing its source. The grade becomes ${S.fixedGrade}. The stretch test becomes required. ${S.admittedBefore} grades down to ${S.admittedAfter}, and ${S.gapsBefore} gaps to ${S.gapsAfter}.`,
      enter: open("05-fix"),
    },
    {
      id: "06-allied",
      name: "Newer editions and the licence",
      duration: 12,
      screen: `${S.newerEditions} test-standard cards roll their years forward to the newer editions. A bundle of ${S.fixedGrade} bars arrives at the site gate, its tag swings, and a gold stamp lands, "BIS licence", under the ${S.qcoYear} steel order.`,
      line: `It flags ${S.newerEditions} test standards with newer editions, and the ${S.qcoYear} steel order that requires a BIS licence.`,
      enter: open("06-allied"),
    },
    {
      id: "07-built",
      name: "How we built it",
      duration: 16,
      screen: `IS 1786 Table 3 as a grid of ${S.tableValuesTested} cells that tick one by one, beside source cards for IS 13920:2016 Amendment 2 clause 5.3.1 and ${S.qcoSo}.`,
      line: `All ${S.tableValuesTested} entries in IS 1786 Table 3 are typed in and tested. Every limit cites its clause. The tender line is a sample we wrote.`,
      enter: open("07-built"),
    },
    {
      id: "08-end",
      name: "End card",
      duration: 6,
      screen: "SpecSieve, See what your spec lets through, Working prototype on a sample tender, GK Dry Run, Saveetha Engineering College.",
      line: "SpecSieve, by GK Dry Run, Saveetha Engineering College.",
      enter: open("08-end"),
    },
  ],
};
