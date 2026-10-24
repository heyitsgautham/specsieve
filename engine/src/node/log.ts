// Leveled logging for the engine's Node side. Progress and errors go to stderr, so stdout carries
// only the results a caller may pipe. LOG_LEVEL sets the floor (debug, info, warn or error, default
// info), and LOG_FORMAT=json writes one JSON object per line for a log collector.

export const LEVELS = ["debug", "info", "warn", "error"] as const;
export type Level = (typeof LEVELS)[number];
export type Fields = Record<string, unknown>;

export interface Logger {
  debug(msg: string, fields?: Fields): void;
  info(msg: string, fields?: Fields): void;
  warn(msg: string, fields?: Fields): void;
  error(msg: string, fields?: Fields): void;
}

export interface LoggerOptions {
  level?: string;
  format?: string;
  write?: (line: string) => void;
  now?: () => Date;
}

function pick<T extends string>(name: string, value: string | undefined, allowed: readonly T[], fallback: T): T {
  if (value === undefined || value === "") return fallback;
  if ((allowed as readonly string[]).includes(value)) return value as T;
  throw new Error(`${name} must be one of ${allowed.join(", ")}, got "${value}"`);
}

export function createLogger(opts: LoggerOptions = {}): Logger {
  const floor = LEVELS.indexOf(pick("LOG_LEVEL", opts.level, LEVELS, "info"));
  const format = pick("LOG_FORMAT", opts.format, ["text", "json"] as const, "text");
  const write = opts.write ?? ((line: string) => process.stderr.write(line + "\n"));
  const now = opts.now ?? (() => new Date());

  const emit = (level: Level, msg: string, fields: Fields = {}) => {
    if (LEVELS.indexOf(level) < floor) return;
    if (format === "json") {
      write(JSON.stringify({ time: now().toISOString(), level, msg, ...fields }));
      return;
    }
    const extra = Object.entries(fields)
      .map(([k, v]) => `${k}=${typeof v === "string" && !/\s/.test(v) ? v : JSON.stringify(v)}`)
      .join(" ");
    write(`${level.padEnd(5)} ${msg}${extra ? " " + extra : ""}`);
  };

  return {
    debug: (msg, fields) => emit("debug", msg, fields),
    info: (msg, fields) => emit("info", msg, fields),
    warn: (msg, fields) => emit("warn", msg, fields),
    error: (msg, fields) => emit("error", msg, fields),
  };
}
