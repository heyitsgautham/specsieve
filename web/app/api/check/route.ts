// POST /api/check: reads a tender clause the way a supplier will and answers with the grades it
// admits, the worst case, the open gaps and the fixes that close them, through checkClause in
// engine/src/core/check.ts.
import { checkClause } from "@specsieve/engine/core";
import { MAX_BODY_BYTES, checkRequest, issuesOf } from "@/lib/server/check";
import { route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const fail = (status: number, error: string, message: string, extra: object = {}) =>
  Response.json({ error, message, ...extra }, { status, headers: { "cache-control": "no-store" } });

export const POST = route("check", async (req, { log }) => {
  if (!/^application\/json\b/i.test(req.headers.get("content-type") ?? "")) {
    return fail(415, "unsupported_media_type", "Send the body as application/json.");
  }
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return fail(413, "body_too_large", `The body is over ${MAX_BODY_BYTES} bytes.`);
  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return fail(413, "body_too_large", `The body is over ${MAX_BODY_BYTES} bytes.`);

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail(400, "invalid_json", "The body is not valid JSON.");
  }
  const parsed = checkRequest.safeParse(json);
  if (!parsed.success) {
    return fail(400, "invalid_request", "The body does not match the request schema.", { issues: issuesOf(parsed.error) });
  }

  const result = checkClause(parsed.data);
  if ("error" in result) {
    const { status, error, message } = result;
    return fail(status, error, message);
  }
  log.info({ admitted: result.admitted.length, gaps: result.gaps.length, applied: result.applied.length, zone: result.site.zone }, "clause checked");
  return Response.json(result, { headers: { "cache-control": "no-store" } });
});
