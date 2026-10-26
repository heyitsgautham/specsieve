// Turns an error Next caught outside the route wrapper, in a page render or a server component,
// into one structured log line. Next shows the browser only the error's digest, so the line
// carries the digest too and a user's report can be matched to the stack.
import type { Logger } from "pino";

export interface ErrorRequest {
  path: string;
  method: string;
  headers: Record<string, string | string[] | undefined>;
}

export interface ErrorContext {
  routerKind: string;
  routePath: string;
  routeType: string;
  renderSource?: string;
}

export function reportRequestError(log: Logger, err: unknown, request: Readonly<ErrorRequest>, context: Readonly<ErrorContext>): void {
  const id = request.headers["x-request-id"];
  log.error(
    {
      err,
      digest: typeof err === "object" && err !== null && "digest" in err ? String(err.digest) : undefined,
      method: request.method,
      // the path without its query string, which may carry user input
      path: request.path.split("?")[0],
      routePath: context.routePath,
      routeType: context.routeType,
      renderSource: context.renderSource,
      requestId: typeof id === "string" ? id : undefined,
    },
    "unhandled request error",
  );
}
