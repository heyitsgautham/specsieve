// Builds the six tracked changes for a clause, each from data and each citing its clause,
// and applies any subset of them as tracked changes over the original text.
import type { Fix, Grade, SourceRef } from "../types";
import { admittedBy, agtFloor, chooseGrade } from "./checks";
import { QCO, findStandard, gradeRow, rule, standard } from "./data";
import { parseClause, span } from "./parse";

export const FIX_ORDER = ["fix-edition", "fix-grade", "fix-ratio", "fix-overstrength", "fix-agt", "fix-certification"] as const;

const IS13920 = standard("IS 13920");
const AMD2 = IS13920.amendments.find((a) => a.no === 2);

/** Table 3 row (v) and its footnote 2, which leave the Agt test to the purchaser. */
export function agtCite(grade: Grade): SourceRef {
  const src = gradeRow(grade).source;
  return { ...src, label: `${src.label}, row (v) and footnote 2` };
}

export interface FixPlan {
  fixes: Fix[];
  grade: Grade | null;
}

export function buildFixes(clauseText: string): FixPlan {
  const p = parseClause(clauseText);
  const fixes: Fix[] = [];
  const insertAt = span(p.spans, "insert-point");

  const rec = p.cited ? findStandard(p.cited.id) : undefined;
  if (p.cited && rec) {
    const s = span(p.spans, "cited");
    if (s && rec.year !== p.cited.year) {
      const n = rec.amendmentCount;
      fixes.push({
        id: "fix-edition",
        gapId: "edition",
        op: "replace",
        at: { start: s.start, end: s.end },
        text: n > 0 ? `${rec.year} with Amendments 1 to ${n}` : String(rec.year),
        label: `${rec.id}:${rec.year} + ${n} Amd`,
        cite: rec.source,
      });
    }
  }

  const grade = p.gradePhrase ? chooseGrade(p.gradePhrase.base) : null;
  const gs = span(p.spans, "grade");
  if (grade && gs) {
    // Name the product as IS 1786 names it when the product phrase runs straight into the grade.
    const ps = span(p.spans, "product");
    const joined = ps && /^,?\s*$/.test(clauseText.slice(ps.end, gs.start));
    fixes.push({
      id: "fix-grade",
      gapId: "grade",
      op: "replace",
      at: { start: joined && ps ? ps.start : gs.start, end: gs.end },
      text: joined ? `High strength deformed steel bars, grade ${grade}` : `grade ${grade}`,
      label: "IS 13920 5.3.1(a)(d)",
      cite: rule("elongation-min").source,
    });
  }

  if (insertAt && grade) {
    const [lo, hi] = [rule("ts-ys-min").value as number, rule("ts-ys-max").value as number];
    fixes.push({
      id: "fix-ratio",
      gapId: "ratio",
      op: "insert",
      at: { start: insertAt.start, end: insertAt.start },
      text: ` Ratio of tensile strength to actual 0.2 percent proof stress from ${lo.toFixed(2)} to ${hi.toFixed(2)}, as IS 13920:2016 clause 5.3.1 with Amendment ${AMD2?.no ?? 2} requires.`,
      label: "IS 13920 5.3.1(b)(c)",
      cite: rule("ts-ys-max").source,
    });
    const cap = Math.round(gradeRow(grade).proofStressMin * (1 + (rule("overstrength-cap").value as number)));
    fixes.push({
      id: "fix-overstrength",
      gapId: "overstrength",
      op: "insert",
      at: { start: insertAt.start, end: insertAt.start },
      text: ` Actual 0.2 percent proof stress not more than ${cap} N/mm2, as IS 13920:2016 clause 5.3.2 requires.`,
      label: "IS 13920 5.3.2",
      cite: rule("overstrength-cap").source,
    });
  }

  // The solver sees two admitted sets, the clause as written and the one grade the grade fix leaves.
  // The Agt test asks for the lowest minimum across both, so the fix exists whenever the agt-test
  // gap can open, with or without the grade fix.
  const written = p.gradePhrase ? admittedBy(p.gradePhrase.base, p.gradePhrase.orHigher) : [];
  const agt = agtFloor(grade ? [...written, grade] : written);
  if (insertAt && agt) {
    fixes.push({
      id: "fix-agt",
      gapId: "agt-test",
      op: "insert",
      at: { start: insertAt.start, end: insertAt.start },
      text: ` Total elongation at maximum force at least ${agt.value} percent, to be tested.`,
      label: "IS 1786 Table 3",
      cite: agtCite(agt.grade),
    });
  }

  const ms = span(p.spans, "make");
  if (grade && (ms || insertAt)) {
    const at = ms ? { start: ms.start, end: ms.end } : { start: insertAt!.start, end: insertAt!.start };
    fixes.push({
      id: "fix-certification",
      gapId: "certification",
      op: ms ? "replace" : "insert",
      at,
      text: ms
        ? `. Each bundle shall bear the BIS ${QCO.mark} under a valid licence whose scope covers grade ${grade}, as the ${QCO.name} requires`
        : ` Each bundle shall bear the BIS ${QCO.mark} under a valid licence whose scope covers grade ${grade}, as the ${QCO.name} requires.`,
      label: QCO.soNumber,
      cite: QCO.source,
    });
  }

  return { fixes, grade };
}

export interface Segment {
  kind: "keep" | "del" | "ins";
  text: string;
  fixId?: string;
}

/**
 * Lays the applied fixes over the original text as tracked changes.
 * At one position, inserts come first in fix order, then a replacement that starts there.
 * The order the user applied them in never changes the final text.
 */
export function applyFixes(original: string, fixes: Fix[], applied: readonly string[]): { segments: Segment[]; text: string } {
  const rank = (id: string) => FIX_ORDER.indexOf(id as (typeof FIX_ORDER)[number]);
  const active = fixes.filter((f) => applied.includes(f.id)).sort((a, b) => rank(a.id) - rank(b.id));
  const replaces = active.filter((f) => f.op === "replace").sort((a, b) => a.at.start - b.at.start);
  for (let i = 1; i < replaces.length; i++) {
    if (replaces[i].at.start < replaces[i - 1].at.end) throw new Error(`${replaces[i].id} overlaps ${replaces[i - 1].id}`);
  }

  const segments: Segment[] = [];
  const push = (s: Segment) => {
    const last = segments[segments.length - 1];
    if (s.kind === "keep" && last?.kind === "keep") last.text += s.text;
    else if (s.text) segments.push(s);
  };

  let cursor = 0;
  for (;;) {
    for (const f of active) if (f.op === "insert" && f.at.start === cursor) push({ kind: "ins", text: f.text, fixId: f.id });
    const r = replaces.find((f) => f.at.start === cursor);
    if (r) {
      push({ kind: "del", text: original.slice(r.at.start, r.at.end), fixId: r.id });
      push({ kind: "ins", text: r.text, fixId: r.id });
      cursor = r.at.end;
      continue;
    }
    if (cursor >= original.length) break;
    const next = Math.min(original.length, ...active.map((f) => f.at.start).filter((s) => s > cursor));
    push({ kind: "keep", text: original.slice(cursor, next) });
    cursor = next;
  }

  const text = segments
    .filter((s) => s.kind !== "del")
    .map((s) => s.text)
    .join("");
  return { segments, text };
}
