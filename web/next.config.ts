import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./lib/security-headers";

// The engine and the data live beside web/, so the bundler's root is the repo root.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const config: NextConfig = {
  transpilePackages: ["@specsieve/engine"],
  turbopack: { root },
  outputFileTracingRoot: root,
  devIndicators: false,
  reactStrictMode: true,
  // No "X-Powered-By: Next.js" banner for scanners to key on.
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
};

export default config;
