import { describe, expect, it, vi } from "vitest";
import { SAMPLE } from "@specsieve/engine/core";
import { GET as metricsRoute } from "../app/api/metrics/route";
import { POST as check } from "../app/api/check/route";
import { GET as health } from "../app/api/health/route";
import { createMetrics, metrics, recordRequest } from "../lib/server/metrics";
import { route } from "../lib/server/http";
import { createLogger } from "../lib/server/log";

const scrape = async () => {
  const res = await metricsRoute(new Request("http://localhost:3108/api/metrics"));
  return { res, text: await res.text() };
};

describe("recordRequest", () => {
  it("counts a request and samples its latency under its route, method and status", async () => {
    const m = createMetrics();
    recordRequest("check", "POST", 200, 0.004, m);
    recordRequest("check", "POST", 200, 0.3, m);
    recordRequest("check", "POST", 400, 0.001, m);
    const text = await m.registry.metrics();
    expect(text).toContain('http_requests_total{route="check",method="POST",status="200"} 2');
    expect(text).toContain('http_requests_total{route="check",method="POST",status="400"} 1');
    expect(text).toContain('http_request_duration_seconds_bucket{le="0.005",route="check",method="POST",status="200"} 1');
    expect(text).toContain('http_request_duration_seconds_bucket{le="0.5",route="check",method="POST",status="200"} 2');
    expect(text).toContain('http_request_duration_seconds_count{route="check",method="POST",status="200"} 2');
  });
});

describe("GET /api/metrics", () => {
  it("exposes the requests the routes answered, in Prometheus text format", async () => {
    await check(
      new Request("http://localhost:3108/api/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clauseText: SAMPLE.clauseText }),
      }),
    );
    await check(new Request("http://localhost:3108/api/check", { method: "POST", headers: { "content-type": "text/plain" }, body: "x" }));
    await health(new Request("http://localhost:3108/api/health"));

    const { res, text } = await scrape();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/plain; version=0.0.4; charset=utf-8");
    expect(text).toContain('http_requests_total{route="check",method="POST",status="200"} 1');
    expect(text).toContain('http_requests_total{route="check",method="POST",status="415"} 1');
    expect(text).toContain('http_requests_total{route="health",method="GET",status="200"} 1');
  });

  it("includes Node's process metrics", async () => {
    const { text } = await scrape();
    expect(text).toMatch(/^process_cpu_user_seconds_total \d/m);
    expect(text).toMatch(/^nodejs_heap_size_used_bytes \d/m);
  });

  it("counts a handler that throws as a 500", async () => {
    const silent = createLogger({ destination: { write: () => {} } });
    const boom = route(
      "boom",
      () => {
        throw new Error("no");
      },
      { logger: silent },
    );
    await boom(new Request("http://localhost:3108/api/boom"));
    expect(await metrics.registry.metrics()).toContain('http_requests_total{route="boom",method="GET",status="500"} 1');
  });

  it("keeps one registry however many times the module loads", async () => {
    vi.resetModules();
    const again = await import("../lib/server/metrics");
    expect(again.metrics).toBe(metrics);
  });
});
