// GET /api/metrics: the Prometheus text exposition of web/lib/server/metrics.ts, for a scraper.
import { route } from "@/lib/server/http";
import { metrics } from "@/lib/server/metrics";

export const dynamic = "force-dynamic";

// A scraper calls this every few seconds, so a healthy answer logs at debug.
export const GET = route(
  "metrics",
  async () => new Response(await metrics.registry.metrics(), { headers: { "content-type": metrics.registry.contentType, "cache-control": "no-store" } }),
  { quiet: true },
);
