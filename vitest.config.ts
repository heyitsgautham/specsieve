// One test run for the whole workspace: `pnpm test` from the repo root runs every project's
// suite, and `pnpm test:coverage` adds V8 coverage with the thresholds below.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: ["engine", "web", { test: { name: "scripts", include: ["scripts/**/*.test.ts"] } }],
    coverage: {
      provider: "v8",
      include: ["engine/src/core/**/*.ts", "web/lib/**/*.ts", "web/app/api/**/*.ts", "web/components/film/summary.ts", "web/instrumentation.ts"],
      // The frame loop and React hooks in clock.ts need a browser, and the recorder exercises
      // them there. Its pure easing helpers have tests in web/test/clock.test.ts.
      exclude: ["web/lib/clock.ts"],
      reporter: ["text-summary", "text", "lcov"],
      reportsDirectory: "coverage",
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 75 },
    },
  },
});
