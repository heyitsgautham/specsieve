// Fails if a file git would publish, or its name, contains a name kept out of the public repo.
// The names come from the web app's .env.local, which git ignores: every value of a
// NEXT_PUBLIC_ variable not listed in PUBLIC_ENV_KEYS, plus PRIVATE_TERMS split on "|".
// Terms of four characters or fewer match as whole words in any script, see private-names-lib.ts.
// Runs on Node 23+ directly, no tsx needed:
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
import { findHits, privateTerms } from "./private-names-lib.ts";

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
const terms = privateTerms(process.env);

const staged = process.argv.includes("--staged");
const files = execFileSync("git", ["ls-files", ...(staged ? ["--cached"] : ["--cached", "--others", "--exclude-standard"])], { cwd: ROOT, encoding: "utf8" })
  .split("\n")
  .filter((f) => f && !/\.(png|gif|jpe?g|webp|ico|woff2?|ttf|otf|parquet|mp4|mov|pdf|zip)$/i.test(f));

const hits = findHits(
  files.map((path) => ({
    path,
    text: staged
      ? execFileSync("git", ["show", `:${path}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 })
      : existsSync(resolve(ROOT, path))
        ? readFileSync(resolve(ROOT, path), "utf8")
        : "",
  })),
  terms,
);
if (hits.length) {
  console.error(`private names found:\n  ${hits.join("\n  ")}`);
  process.exit(1);
}
console.log(`no private names in ${files.length} files`);
