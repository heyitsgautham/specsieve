// Prometheus metrics for the web server, scraped from GET /api/metrics: a request counter and a
// latency histogram per route, method and status, plus Node's default process metrics.
// Next can bundle this module into more than one server chunk, so the registry lives on
// globalThis and every chunk counts into the same one.
import { Counter, Histogram, Registry, collectDefaultMetrics } from "@prometheus-io/client";

type Labels = "route" | "method" | "status";

interface WebMetrics {
  registry: Registry;
  requests: Counter<Labels>;
  duration: Histogram<Labels>;
}

const KEY = Symbol.for("specsieve.web.metrics");

export function createMetrics(): WebMetrics {
  const registry = new Registry();
  collectDefaultMetrics({ register: registry });
  return {
    registry,
    requests: new Counter({
      name: "http_requests_total",
      help: "API requests answered, by route, method and status",
      labelNames: ["route", "method", "status"],
      registers: [registry],
    }),
    duration: new Histogram({
      name: "http_request_duration_seconds",
      help: "Time to answer an API request, by route, method and status",
      labelNames: ["route", "method", "status"],
      buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
      registers: [registry],
    }),
  };
}

const store = globalThis as typeof globalThis & { [KEY]?: WebMetrics };
export const metrics: WebMetrics = (store[KEY] ??= createMetrics());

export function recordRequest(route: string, method: string, status: number, seconds: number, m: WebMetrics = metrics): void {
  const labels = { route, method, status: String(status) };
  m.requests.inc(labels);
  m.duration.observe(labels, seconds);
}
