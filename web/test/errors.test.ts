import { afterEach, describe, expect, it, vi } from "vitest";
import { reportRequestError } from "../lib/server/errors";
import { createLogger, log } from "../lib/server/log";
import { onRequestError } from "../instrumentation";

function capture() {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger({ destination: { write: (s: string) => lines.push(JSON.parse(s)) } });
  return { logger, lines };
}

const request = { path: "/?film=1&view=04-hero", method: "GET", headers: { "x-request-id": "trace-0003", cookie: "session=secret" } };
const context = { routerKind: "App Router", routePath: "/", routeType: "render", renderSource: "server-rendering", revalidateReason: undefined } as const;

describe("reportRequestError", () => {
  it("logs the error, its digest, the route and the request id as one error line", () => {
    const { logger, lines } = capture();
    const err = Object.assign(new Error("solver blew up"), { digest: "2093745012" });
    reportRequestError(logger, err, request, context);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: "error",
      msg: "unhandled request error",
      digest: "2093745012",
      method: "GET",
      path: "/",
      routePath: "/",
      routeType: "render",
      renderSource: "server-rendering",
      requestId: "trace-0003",
    });
    expect(lines[0].err).toMatchObject({ type: "Error", message: "solver blew up" });
  });

  it("keeps the query string and the cookies out of the log", () => {
    const { logger, lines } = capture();
    reportRequestError(logger, new Error("x"), request, context);
    const line = JSON.stringify(lines[0]);
    expect(line).not.toContain("film=1");
    expect(line).not.toContain("session=secret");
  });

  it("copes with a thrown value that is not an Error", () => {
    const { logger, lines } = capture();
    reportRequestError(logger, "plain string", { ...request, headers: {} }, context);
    expect(lines[0]).toMatchObject({ level: "error", err: "plain string", msg: "unhandled request error" });
    expect(lines[0].digest).toBeUndefined();
    expect(lines[0].requestId).toBeUndefined();
  });
});

describe("onRequestError", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("reports through the server logger in the Node runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const spy = vi.spyOn(log, "error").mockImplementation(() => {});
    await onRequestError(new Error("render failed"), request, context);
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0][1]).toBe("unhandled request error");
  });

  it("does nothing in the edge runtime, where pino cannot run", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    const spy = vi.spyOn(log, "error").mockImplementation(() => {});
    await onRequestError(new Error("render failed"), request, context);
    expect(spy).not.toHaveBeenCalled();
  });
});
