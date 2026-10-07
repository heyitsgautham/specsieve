import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["node_modules"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/core/**/*.ts"],
    rules: {
      // core runs in the browser, so it must never reach for Node built-ins
      "no-restricted-imports": ["error", { patterns: ["node:*", "../node/*", "fs", "path"] }],
    },
  },
);
