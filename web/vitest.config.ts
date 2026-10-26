import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The web suite covers the pure modules in lib/, the route handlers, and components rendered to
// static markup with react-dom/server, so it runs in Node without a DOM.
export default defineConfig({
  resolve: { alias: { "@": path.dirname(fileURLToPath(import.meta.url)) } },
  // Route tests log through the real logger; keep the run's output to failures.
  test: { include: ["test/**/*.test.{ts,tsx}"], environment: "node", env: { LOG_LEVEL: "error" } },
});
