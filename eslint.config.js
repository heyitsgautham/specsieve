// Lints the files that sit outside the two packages: the repo scripts, the recorder and root configs.
// engine/ and web/ keep their own configs, and `pnpm lint` runs all three.
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["engine/**", "web/**", "node_modules/**", "coverage/**", "recording/out/**", "data/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{js,mjs,ts}"],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // the storyboard and recorder pass functions into the page, where browser globals exist
    files: ["recording/**/*.mjs"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
);
