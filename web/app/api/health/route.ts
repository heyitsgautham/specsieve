// Liveness probe for containers and load balancers: GET /api/health answers 200 while the
// server is up. It also reports the derived data the pages render from, so a probe catches an
// image built without data/derived.
import { STATS } from "@specsieve/engine/derived";
import { route } from "@/lib/server/http";

// Answer per request, so the probe reflects the running server rather than a build-time snapshot.
export const dynamic = "force-dynamic";

// Probes call this every 30 s, so a healthy answer logs at debug.
export const GET = route(
  "health",
  () => {
    const ready = STATS.standardsInCatalogue > 0 && STATS.admittedBefore > 0;
    return Response.json(
      { status: ready ? "ok" : "degraded", standards: STATS.standardsInCatalogue },
      { status: ready ? 200 : 503, headers: { "cache-control": "no-store" } },
    );
  },
  { quiet: true },
);
