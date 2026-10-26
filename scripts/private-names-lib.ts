// The matching rules behind scripts/private-names.ts, kept free of side effects so tests can
// load them without an env file or a git checkout.

/** Terms to keep out of the repo: every NEXT_PUBLIC_ value not in PUBLIC_ENV_KEYS, plus PRIVATE_TERMS split on "|". */
export function privateTerms(env: Record<string, string | undefined>): string[] {
  const publicKeys = new Set((env.PUBLIC_ENV_KEYS ?? "NEXT_PUBLIC_PRODUCT,NEXT_PUBLIC_TAGLINE").split(",").map((k) => k.trim()));
  return [
    ...Object.entries(env)
      .filter(([k]) => k.startsWith("NEXT_PUBLIC_") && !publicKeys.has(k))
      .map(([, v]) => v),
    ...(env.PRIVATE_TERMS ?? "").split("|"),
  ]
    .map((t) => t?.trim().toLowerCase())
    .filter((t): t is string => !!t);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A letter, a combining mark such as a Devanagari vowel sign, a digit or an underscore, in any
// script. \b only knows ASCII word characters, so it never fires inside Hindi or Tamil text.
const WORD = "[\\p{L}\\p{M}\\p{N}_]";

/**
 * A matcher for one term. Terms of four characters or fewer match as whole words, so a short
 * event acronym does not trip on a struct format string; longer terms match anywhere.
 */
export function matcher(term: string): RegExp {
  const t = escape(term);
  return new RegExp(term.length <= 4 ? `(?<!${WORD})${t}(?!${WORD})` : t, "iu");
}

/** "file: \"term\"" for each term found in a file's text or its path. */
export function findHits(files: { path: string; text: string }[], terms: string[]): string[] {
  const matchers = terms.map((t) => ({ t, re: matcher(t) }));
  const hits: string[] = [];
  for (const f of files) for (const { t, re } of matchers) if (re.test(f.text) || re.test(f.path)) hits.push(`${f.path}: "${t}"`);
  return hits;
}
