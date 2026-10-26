// Wraps every route handler with what each request needs on the way in and out: a request id,
// one structured log line with the status and duration, a count and a latency sample in the
// Prometheus metrics, and a JSON 500 that names the request id instead of a stack trace when the
// handler throws.
import { randomUUID } from "node:crypto";
import type { Logger } from "pino";
import { log as rootLog } from "./log";
import { recordRequest } from "./metrics";

export interface RequestContext {
  requestId: string;
  log: Logger;
}

export type Handler = (req: Request, ctx: RequestContext) => Response | Promise<Response>;

export interface RouteOptions {
  // Log successful requests at debug, for probes that would otherwise flood the log.
  quiet?: boolean;
  logger?: Logger;
}

// A caller's id is kept when it looks like one, so a request can be traced across a proxy.
const REQUEST_ID = /^[A-Za-z0-9._-]{8,128}$/;

export function requestId(req: Request): string {
  const given = req.headers.get("x-request-id");
  return given && REQUEST_ID.test(given) ? given : randomUUID();
}

export function route(name: string, handler: Handler, opts: RouteOptions = {}): (req: Request) => Promise<Response> {
  return async (req: Request) => {
    const started = performance.now();
    const id = requestId(req);
    const log = (opts.logger ?? rootLog).child({ requestId: id, route: name });
    let res: Response;
    try {
      res = await handler(req, { requestId: id, log });
    } catch (err) {
      log.error({ err }, "request failed");
      res = Response.json({ error: "internal", message: "The server failed to answer this request.", requestId: id }, { status: 500 });
    }
    res.headers.set("x-request-id", id);
    const ms = performance.now() - started;
    recordRequest(name, req.method, res.status, ms / 1000);
    const fields = { method: req.method, path: new URL(req.url).pathname, status: res.status, durationMs: Math.round(ms * 10) / 10 };
    if (res.status >= 500) log.error(fields, "request");
    else if (res.status >= 400) log.warn(fields, "request");
    else if (opts.quiet) log.debug(fields, "request");
    else log.info(fields, "request");
    return res;
  };
}
