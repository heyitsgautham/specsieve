// The allied table: what IS 1786 cites in its clause 2, and the codes that cite it back
// in BIS's cross-reference data, each with the cited edition beside the latest one.
import type { AlliedRow } from "../types";
import { CATALOGUE, standard } from "./data";

const GROUP_ORDER: AlliedRow["group"][] = ["test-method", "supply", "use-code", "installation"];

export function alliedRows(productId = "IS 1786"): AlliedRow[] {
  const product = standard(productId);
  const rows: AlliedRow[] = [];
  for (const rec of CATALOGUE) {
    if (!rec.allied || rec.id === productId) continue;
    const cite = product.cites.find((c) => c.id === rec.id);
    const citedBack = product.citedBy.some((c) => c.startsWith(`${rec.id}:`));
    if (!cite && !citedBack) continue;
    const citedYear = cite?.year ?? null;
    const latestYear = rec.year > 0 ? rec.year : null;
    rows.push({
      group: rec.allied,
      id: rec.id,
      title: rec.title,
      shortTitle: rec.shortTitle,
      citedYear,
      latestYear,
      newer: citedYear !== null && latestYear !== null && latestYear > citedYear,
      edge: cite && citedBack ? "both" : cite ? "cites" : "cited-by",
      source: rec.source,
    });
  }
  return rows.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) || a.id.localeCompare(b.id, "en", { numeric: true }));
}

export const ALLIED_GROUP_LABEL: Record<AlliedRow["group"], string> = {
  "test-method": "Test methods",
  supply: "Supply",
  "use-code": "Use codes",
  installation: "Installation",
};
