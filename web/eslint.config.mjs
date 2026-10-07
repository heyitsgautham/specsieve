import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "next-env.d.ts"] },
  {
    // the browser bundle must never pull in the engine's Node side
    rules: { "no-restricted-imports": ["error", { patterns: ["@specsieve/engine/src/node/*", "**/engine/src/node/*"] }] },
  },
];

export default config;
