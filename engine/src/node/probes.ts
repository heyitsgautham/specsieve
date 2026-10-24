// The probe inputs in data/samples/probes.json, checked at the CLI's door so a bad edit fails
// with the field it broke rather than as a crash halfway through embedding.

export interface Probe {
  id: string;
  text: string;
}

export function parseProbes(json: unknown): Probe[] {
  const list = (json as { probes?: unknown } | null)?.probes;
  if (!Array.isArray(list)) throw new Error("probes.json: expected a top-level `probes` array");
  const seen = new Set<string>();
  return list.map((p, i) => {
    const at = `probes.json: probes[${i}]`;
    if (typeof p !== "object" || p === null) throw new Error(`${at} must be an object`);
    const { id, text } = p as Record<string, unknown>;
    if (typeof id !== "string" || !id.trim()) throw new Error(`${at}.id must be a non-empty string`);
    if (typeof text !== "string" || !text.trim()) throw new Error(`${at}.text must be a non-empty string`);
    if (seen.has(id)) throw new Error(`${at}.id "${id}" repeats an earlier probe`);
    seen.add(id);
    return { id, text };
  });
}
