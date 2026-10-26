import { describe, expect, it } from "vitest";
import { createLogger, logLevel } from "../lib/server/log";

function capture(level?: string) {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger({ level, destination: { write: (s: string) => lines.push(JSON.parse(s)) } });
  return { logger, lines };
}

describe("createLogger", () => {
  it("writes one JSON object per line with an ISO time, a level name and the service", () => {
    const { logger, lines } = capture();
    logger.info({ route: "check" }, "request");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ level: "info", service: "specsieve-web", route: "check", msg: "request" });
    expect(lines[0].time).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it("drops lines under the floor LOG_LEVEL sets", () => {
    const { logger, lines } = capture("warn");
    logger.info("hidden");
    logger.debug("hidden");
    logger.warn("shown");
    expect(lines.map((l) => l.msg)).toEqual(["shown"]);
  });

  it("serialises an error with its type, message and stack", () => {
    const { logger, lines } = capture();
    logger.error({ err: new TypeError("bad input") }, "request failed");
    expect(lines[0].err).toMatchObject({ type: "TypeError", message: "bad input" });
    expect(String((lines[0].err as { stack: string }).stack)).toContain("TypeError: bad input");
  });
});

describe("logLevel", () => {
  it("defaults to info when LOG_LEVEL is unset or empty", () => {
    expect(logLevel(undefined)).toBe("info");
    expect(logLevel("")).toBe("info");
  });

  it("accepts the four levels the engine CLI accepts", () => {
    expect(["debug", "info", "warn", "error"].map(logLevel)).toEqual(["debug", "info", "warn", "error"]);
  });

  it("names the variable and the allowed values on a typo", () => {
    expect(() => logLevel("verbose")).toThrow('LOG_LEVEL must be one of debug, info, warn, error, got "verbose"');
  });
});
