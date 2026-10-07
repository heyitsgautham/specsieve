// Fails if a file git would publish, or its name, contains a name kept out of the public repo.
// The names come from the web app's .env.local, which git ignores: every value of a
// NEXT_PUBLIC_ variable not listed in PUBLIC_ENV_KEYS, plus PRIVATE_TERMS split on "|".
// Terms of four characters or fewer match as whole words, so a short event acronym
// does not trip on a struct format string. Runs on Node 23+ directly, no tsx needed:
//
//   node scripts/private-names.ts            check tracked files plus untracked files git doesn't ignore
//   node scripts/private-names.ts --staged   check what is staged, used by .githooks/pre-commit
//
// The env file is PRIVATE_NAMES_ENV if set, else the first of apps/web/.env.local,
// web/.env.local and .env.local that exists.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ENV = [process.env.PRIVATE_NAMES_ENV, "apps/web/.env.local", "web/.env.local", ".env.local"]
  .filter((p): p is string => !!p)
  .map((p) => resolve(ROOT, p))
  .find(existsSync);

if (!ENV) {
  console.error("no .env.local found, so no private names to check. Set PRIVATE_NAMES_ENV to its path.");
  process.exit(1);
}
process.loadEnvFile(ENV);
const publicKeys = new Set((process.env.PUBLIC_ENV_KEYS ?? "NEXT_PUBLIC_PRODUCT,NEXT_PUBLIC_TAGLINE").split(",").map((k) => k.trim()));
const terms = [
  ...Object.entries(process.env)
    .filter(([k]) => k.startsWith("NEXT_PUBLIC_") && !publicKeys.has(k))
    .map(([, v]) => v),
  ...(process.env.PRIVATE_TERMS ?? "").split("|"),
]
  .map((t) => t?.trim().toLowerCase())
  .filter((t): t is string => !!t);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const matchers = terms.map((t) => ({ t, re: new RegExp(t.length <= 4 ? `\\b${escape(t)}\\b` : escape(t), "i") }));

const staged = process.argv.includes("--staged");
const files = execFileSync("git", ["ls-files", ...(staged ? ["--cached"] : ["--cached", "--others", "--exclude-standard"])], { cwd: ROOT, encoding: "utf8" })
  .split("\n")
  .filter((f) => f && !/\.(png|gif|jpe?g|webp|ico|woff2?|ttf|otf|parquet|mp4|mov|pdf|zip)$/i.test(f));

const hits: string[] = [];
for (const f of files) {
  const text = staged
    ? execFileSync("git", ["show", `:${f}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 })
    : existsSync(resolve(ROOT, f))
      ? readFileSync(resolve(ROOT, f), "utf8")
      : "";
  for (const { t, re } of matchers) if (re.test(text) || re.test(f)) hits.push(`${f}: "${t}"`);
}
if (hits.length) {
  console.error(`private names found:\n  ${hits.join("\n  ")}`);
  process.exit(1);
}
console.log(`no private names in ${files.length} files`);
