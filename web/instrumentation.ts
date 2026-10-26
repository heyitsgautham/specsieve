// Next calls onRequestError for any error thrown while it renders a page or runs a server
// component. Route handlers catch their own errors in web/lib/server/http.ts, so this catches the
// rest. The logger is Node-only, so the edge runtime skips it.
import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ log }, { reportRequestError }] = await Promise.all([import("./lib/server/log"), import("./lib/server/errors")]);
  reportRequestError(log, err, request, context);
};
