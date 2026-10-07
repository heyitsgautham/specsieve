// The film, scene by scene, for recording/record.mjs. Every number in a voice line comes from
// data/derived/stats.json or analysis.json through a template string, so the video says what
// the engine computed. Each scene opens on its own deep link, so `--only <id>` works.
import { readFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`../data/derived/${f}`, import.meta.url), "utf8"));
const S = read("stats.json");
const A = read("analysis.json");

const ZONE_WORDS = { II: "two", III: "three", IV: "four", V: "five" };
const zone = ZONE_WORDS[S.zone];
const grade = A.gradePhrase.base; // "Fe 500"
const use = S.siteUse.replace(/ building$/, ""); // "school"
const open = (id) => async (ctx) => ctx.goto(`/?view=${id}`);

export default {
  url: "http://localhost:3108",
  fps: 30,
  viewport: { width: 1600, height: 900, scale: 1.2 },
  title: "SpecSieve demo",
  leadIn: 0.3,
  clockStart: "2026-10-08T10:00:00",
  say: [
    ["SpecSieve", "spec sieve"],
    ["IS 13920", "I S thirteen nine twenty"],
    ["IS 1786", "I S seventeen eighty-six"],
    ["Fe 500D", "F E five hundred D"],
    ["Fe 500", "F E five hundred"],
    [String(S.elongationMin), "fourteen point five"],
    ["Zone III", "zone three"],
    ["BIS", "B I S"],
  ],
  scenes: [
    {
      id: "01-world",
      name: "The world",
      duration: 14,
      screen: `A three-storey RC school block draws itself, with a chip "${S.city} · Zone ${S.zone} · Z = ${S.z.toFixed(2)}". The camera pushes into a beam-column joint, the frame shakes once, and one bar necks under "elongation". Its bundle tag links to the tender line.`,
      line: `A new ${use} in ${S.city}, seismic zone ${zone}. In an earthquake, its steel must stretch before it breaks. One tender line buys that steel.`,
      enter: open("01-world"),
    },
    {
      id: "02-today",
      name: "How it is done today",
      duration: 13,
      screen: `A plain sample tender page. Clause 4.2 highlights, a stamp lands, "Copied from an earlier tender", and "IS 1786:${S.citedEdition}" and "${A.gradePhrase.text}" take pale highlights.`,
      line: `The officer copies this clause from an old tender. It cites the ${S.citedEdition} edition, and asks for ${grade} or higher.`,
      enter: open("02-today"),
    },
    {
      id: "03-read",
      name: "SpecSieve reads it",
      duration: 14,
      screen: `The workspace. The clause pastes in, the Hindi site text types out, chips read ${A.product}, ${S.siteUse}, ${S.city} and Zone ${S.zone}. Ranked standards fill in, IS 13920 tagged "from the use, not the text", and the edition chip reads "cited ${S.citedEdition} · current ${S.currentEdition} · ${S.amendmentCount} amendments".`,
      line: `It reads the site in Hindi. A zone ${zone} ${use} brings in IS 13920, the ductile detailing code.`,
      enter: open("03-read"),
    },
    {
      id: "04-hero",
      name: "The supplier's view",
      duration: 23,
      screen: `${S.admittedBefore} grade bars against the dashed ${S.elongationMin} % line. ${S.belowElongation} bars turn red, ${S.notPermittedGrades} grades take a hatch, counters read ${S.admittedBefore}, ${S.belowElongation} and ${S.gapsBefore}. The ${S.worstGrade} card rises: "A supplier can ship ${S.worstGrade}. Elongation ${S.worstElongation.toFixed(1)} %. Passes clause 4.2. Fails IS 13920."`,
      line: `Here's what suppliers can ship. ${grade} or higher admits ${S.admittedBefore} grades. IS 13920 asks for ${S.elongationMin} percent elongation. Of the ${S.admittedBefore}, ${S.belowElongation} don't promise it. Higher grades promise less stretch.`,
      enter: open("04-hero"),
    },
    {
      id: "05-fix",
      name: "The fix pass",
      duration: 22,
      screen: `Six tracked changes land in the clause, each with a citation chip. At the grade fix the other cards slide out and ${S.fixedGrade} stays green. Counters roll to ${S.admittedAfter} admitted and ${S.gapsAfter} gaps, and the clause ends in its final form.`,
      line: `Each fix closes one gap and cites its clause. The grade becomes ${S.fixedGrade}. The ratio and stress limits move into the clause. The stretch test becomes required. ${S.admittedBefore} grades down to ${S.admittedAfter}, ${S.gapsBefore} gaps to ${S.gapsAfter}.`,
      enter: open("05-fix"),
    },
    {
      id: "06-allied",
      name: "Allied standards and the licence",
      duration: 12,
      screen: `The allied table, grouped as test methods, supply, use codes and installation, with ${S.newerEditions} newer editions in amber. The certification card slides in with ${S.qcoSo}, and the licence line in the clause glows gold.`,
      line: `It flags ${S.newerEditions} test standards with newer editions, and the ${S.qcoYear} steel order that requires a BIS licence.`,
      enter: open("06-allied"),
    },
    {
      id: "07-built",
      name: "How we built it",
      duration: 15,
      screen: `Four source cards, one at a time: IS 1786 Table 3 as Amendment 3 substituted it, with ${S.tableValuesTested} entries typed and tested; IS 13920 Amendment 2; ${S.qcoName}, ${S.qcoSo}; multilingual MiniLM embeddings.`,
      line: `All ${S.tableValuesTested} Table 3 entries are typed from IS 1786 and tested. Every limit cites its clause. The tender clause is a sample we wrote.`,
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
