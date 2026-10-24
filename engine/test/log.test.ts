import { describe, expect, it } from "vitest";
import { createLogger } from "../src/node/log";

const capture = (opts: { level?: string; format?: string } = {}) => {
  const lines: string[] = [];
  const log = createLogger({ ...opts, write: (l) => lines.push(l), now: () => new Date("2026-10-25T00:00:00Z") });
  return { log, lines };
};

describe("createLogger", () => {
  it("writes info and above by default, as text with key=value fields", () => {
    const { log, lines } = capture();
    log.debug("hidden");
    log.info("wrote data/derived", { files: ["stats.json"], count: 3 });
    log.error("failed", { usage: "pnpm engine derive", code: "E1" });
    expect(lines).toEqual(['info  wrote data/derived files=["stats.json"] count=3', 'error failed usage="pnpm engine derive" code=E1']);
  });

  it("drops everything under the LOG_LEVEL floor", () => {
    const { log, lines } = capture({ level: "warn" });
    log.info("no");
    log.warn("yes");
    expect(lines).toEqual(["warn  yes"]);
  });

  it("includes debug lines when asked", () => {
    const { log, lines } = capture({ level: "debug" });
    log.debug("detail");
    expect(lines).toEqual(["debug detail"]);
  });

  it("writes one JSON object per line with LOG_FORMAT=json", () => {
    const { log, lines } = capture({ format: "json" });
    log.info("matching", { threshold: 0.45 });
    expect(JSON.parse(lines[0])).toEqual({ time: "2026-10-25T00:00:00.000Z", level: "info", msg: "matching", threshold: 0.45 });
  });

  it("treats an empty setting as unset", () => {
    const { log, lines } = capture({ level: "", format: "" });
    log.info("ok");
    expect(lines).toEqual(["info  ok"]);
  });

  it("rejects an unknown level or format, naming the allowed values", () => {
    expect(() => createLogger({ level: "loud" })).toThrow('LOG_LEVEL must be one of debug, info, warn, error, got "loud"');
    expect(() => createLogger({ format: "xml" })).toThrow('LOG_FORMAT must be one of text, json, got "xml"');
  });
});
