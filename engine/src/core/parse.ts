// Reads a tender clause into the parts the solver needs: the cited standard and edition,
// the grade phrase, the size range, the make phrase and the product phrase.
// Each part keeps its character span, so fixes can strike and insert at exact offsets.
import { GRADES, type Grade, type Span } from "../types";

export interface ParsedClause {
  cited: { id: string; year: number } | null;
  gradePhrase: { text: string; base: Grade; orHigher: boolean } | null;
  sizeMm: [number, number] | null;
  makePhrase: string | null;
  productPhrase: string | null;
  spans: Span[];
}

const CITED = /\bIS\s*(\d{1,5}(?:\s*\(Part\s*\d+\))?)\s*:\s*(\d{4})\b/i;
// "Fe 500 grade or higher", "grade Fe 500D", "Fe500 and above"
const GRADE = /\b(?:grade\s+)?Fe\s*(\d{3})([DS])?\b(?:\s+grade)?(\s+(?:or\s+higher|and\s+above|or\s+above))?/i;
const SIZE = /\b(\d{1,2})\s*mm\s*(?:to|-|–)\s*(\d{1,2})\s*mm(?:\s*dia(?:meter)?)?/i;
// The make phrase leaves the sentence-ending period alone, so a fix that replaces it joins cleanly.
const MAKE = /,?\s*of\s+(?:approved|reputed|standard)\s+make/i;
const PRODUCT = /\b(TMT\s+bars?|TMT\s+steel|deformed\s+(?:steel\s+)?bars?|rebars?|steel\s+rods?|sariya)\b/i;

function spanOf(text: string, m: RegExpExecArray | null, field: Span["field"]): Span | null {
  if (!m) return null;
  return { field, start: m.index, end: m.index + m[0].length };
}

export function parseClause(text: string): ParsedClause {
  const spans: Span[] = [];
  const push = (s: Span | null) => {
    if (s) spans.push(s);
  };

  const c = CITED.exec(text);
  let cited: ParsedClause["cited"] = null;
  if (c) {
    cited = { id: `IS ${c[1].replace(/\s+/g, " ").replace(/\(\s*Part\s*/i, "(Part ")}`, year: Number(c[2]) };
    // The span covers the year only, so the edition fix replaces just the year.
    const yearAt = c.index + c[0].lastIndexOf(c[2]);
    spans.push({ field: "cited", start: yearAt, end: yearAt + 4 });
  }

  const g = GRADE.exec(text);
  let gradePhrase: ParsedClause["gradePhrase"] = null;
  if (g) {
    const name = `Fe ${g[1]}${(g[2] ?? "").toUpperCase()}`;
    const base = (GRADES as readonly string[]).includes(name) ? (name as Grade) : null;
    if (base) {
      gradePhrase = { text: g[0].trim(), base, orHigher: Boolean(g[3]) };
      push(spanOf(text, g, "grade"));
    }
  }

  const s = SIZE.exec(text);
  const sizeMm: ParsedClause["sizeMm"] = s ? [Number(s[1]), Number(s[2])] : null;
  push(spanOf(text, s, "size"));

  const m = MAKE.exec(text);
  const makePhrase = m ? m[0].replace(/^,?\s*/, "") : null;
  push(spanOf(text, m, "make"));

  const p = PRODUCT.exec(text);
  const productPhrase = p ? p[0] : null;
  push(spanOf(text, p, "product"));

  // New requirements go at the end of the clause, one sentence each.
  if (c) spans.push({ field: "insert-point", start: text.length, end: text.length });

  spans.sort((a, b) => a.start - b.start);
  return { cited, gradePhrase, sizeMm, makePhrase, productPhrase, spans };
}

export function span(spans: Span[], field: Span["field"]): Span | undefined {
  return spans.find((s) => s.field === field);
}

const RATIO = /ratio of tensile strength to (?:actual )?0\.2 percent proof stress from (\d+(?:\.\d+)?) to (\d+(?:\.\d+)?)/i;
const CAP = /0\.2 percent proof stress not more than (\d+(?:\.\d+)?) N\/mm2/i;
const AGT = /total elongation at maximum force at least (\d+(?:\.\d+)?) percent, to be tested/i;
const MARK = /BIS Standard Mark under a valid licence/i;

/** What the clause, as it reads now, asks of the steel beyond its grade. */
export function readRequirements(text: string): {
  tsYsRange: [number, number] | null;
  proofStressCap: number | null;
  agtTested: number | null;
  standardMark: boolean;
} {
  const r = RATIO.exec(text);
  const c = CAP.exec(text);
  const a = AGT.exec(text);
  return {
    tsYsRange: r ? [Number(r[1]), Number(r[2])] : null,
    proofStressCap: c ? Number(c[1]) : null,
    agtTested: a ? Number(a[1]) : null,
    standardMark: MARK.test(text),
  };
}
