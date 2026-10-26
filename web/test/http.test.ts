import { describe, expect, it } from "vitest";
import { createLogger } from "../lib/server/log";
import { requestId, route } from "../lib/server/http";

function capture() {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger({ level: "debug", destination: { write: (s: string) => lines.push(JSON.parse(s)) } });
  return { logger, lines };
}

const get = (path: string, headers: Record<string, string> = {}) => new Request(`http://localhost:3108${path}`, { headers });

describe("route", () => {
  it("logs one info line per request with the method, path, status and duration", async () => {
    const { logger, lines } = capture();
    const handler = route("demo", () => Response.json({ ok: true }), { logger });
    const res = await handler(get("/api/demo"));
    expect(res.status).toBe(200);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ level: "info", msg: "request", route: "demo", method: "GET", path: "/api/demo", status: 200 });
    expect(lines[0].durationMs).toBeTypeOf("number");
    expect(lines[0].requestId).toBe(res.headers.get("x-request-id"));
  });

  it("logs a quiet route's success at debug", async () => {
    const { logger, lines } = capture();
    await route("probe", () => new Response("ok"), { logger, quiet: true })(get("/api/probe"));
    expect(lines[0].level).toBe("debug");
  });

  it("logs a 4xx at warn and a 5xx at error, quiet or not", async () => {
    const { logger, lines } = capture();
    await route("a", () => new Response(null, { status: 400 }), { logger, quiet: true })(get("/a"));
    await route("b", () => new Response(null, { status: 503 }), { logger, quiet: true })(get("/b"));
    expect(lines.map((l) => [l.status, l.level])).toEqual([
      [400, "warn"],
      [503, "error"],
    ]);
  });

  it("turns a thrown error into a JSON 500 with the request id, and logs the error", async () => {
    const { logger, lines } = capture();
    const res = await route(
      "boom",
      () => {
        throw new Error("engine fell over");
      },
      { logger },
    )(get("/api/boom", { "x-request-id": "trace-0001" }));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body).toEqual({ error: "internal", message: "The server failed to answer this request.", requestId: "trace-0001" });
    expect(JSON.stringify(body)).not.toContain("engine fell over");
    expect(lines.map((l) => l.msg)).toEqual(["request failed", "request"]);
    expect(lines[0].err).toMatchObject({ message: "engine fell over" });
    expect(lines[1]).toMatchObject({ status: 500, level: "error", requestId: "trace-0001" });
  });

  it("hands the handler the request id and a logger bound to it", async () => {
    const { logger, lines } = capture();
    await route(
      "ctx",
      (_req, ctx) => {
        ctx.log.info({ grades: 8 }, "solved");
        return Response.json({ id: ctx.requestId });
      },
      { logger },
    )(get("/ctx", { "x-request-id": "trace-0002" }));
    expect(lines[0]).toMatchObject({ msg: "solved", grades: 8, requestId: "trace-0002", route: "ctx" });
  });
});

describe("requestId", () => {
  it("keeps a caller's id that looks like one", () => {
    expect(requestId(get("/", { "x-request-id": "3f2a-77b1.c9_x" }))).toBe("3f2a-77b1.c9_x");
  });

  it("replaces a missing, short or unsafe id with a fresh UUID", () => {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    expect(requestId(get("/"))).toMatch(uuid);
    expect(requestId(get("/", { "x-request-id": "abc" }))).toMatch(uuid);
    expect(requestId(get("/", { "x-request-id": "id with spaces; and=more" }))).toMatch(uuid);
  });
});
