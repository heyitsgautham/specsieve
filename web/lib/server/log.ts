// Structured logging for the web app's server side: one JSON object per line on stdout, with an
// ISO time, a level name and the service, for docker logs or any collector to parse.
// LOG_LEVEL sets the floor, as it does for the engine CLI: debug, info, warn or error, default info.
// Never import this from a client component; it runs only in route handlers and instrumentation.
import pino, { type DestinationStream, type Logger } from "pino";

export const LEVELS = ["debug", "info", "warn", "error"] as const;
export type Level = (typeof LEVELS)[number];

export function logLevel(value: string | undefined): Level {
  if (value === undefined || value === "") return "info";
  if ((LEVELS as readonly string[]).includes(value)) return value as Level;
  throw new Error(`LOG_LEVEL must be one of ${LEVELS.join(", ")}, got "${value}"`);
}

export interface LoggerOptions {
  level?: string;
  destination?: DestinationStream;
}

export function createLogger(opts: LoggerOptions = {}): Logger {
  const options = {
    level: logLevel(opts.level),
    base: { service: "specsieve-web" },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: { level: (label: string) => ({ level: label }) },
  };
  return opts.destination ? pino(options, opts.destination) : pino(options);
}

export const log = createLogger({ level: process.env.LOG_LEVEL });
