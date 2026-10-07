// Walks from where and what the steel is for back to the codes that govern it.
// The city comes from a name table, the use from the embedding scores the engine wrote
// at build time, and the use code from one rule, IS 13920 cl 1.1.1.
import type { CityZone, UseLabel, UseScore, Zone } from "../types";
import { CITIES, USE_CODE, USE_LABELS, standard } from "./data";

export interface SiteReading {
  city: CityZone | null;
  matchedOn: string | null; // the name found in the text, "चेन्नई"
  use: (UseLabel & { similarity: number }) | null;
}

export function findCity(text: string): { city: CityZone; matchedOn: string } | null {
  const lower = text.toLowerCase();
  let best: { city: CityZone; matchedOn: string; at: number } | null = null;
  for (const city of CITIES) {
    for (const name of city.names) {
      const at = lower.indexOf(name.toLowerCase());
      if (at >= 0 && (!best || at < best.at)) best = { city, matchedOn: name, at };
    }
  }
  return best ? { city: best.city, matchedOn: best.matchedOn } : null;
}

export function readSite(text: string, useScores: UseScore[]): SiteReading {
  const found = findCity(text);
  const top = [...useScores].sort((a, b) => b.similarity - a.similarity)[0];
  const label = top ? USE_LABELS.find((u) => u.id === top.id) : undefined;
  return {
    city: found?.city ?? null,
    matchedOn: found?.matchedOn ?? null,
    use: label && top ? { ...label, similarity: top.similarity } : null,
  };
}

export interface WalkEdge {
  id: string;
  role: "use-code" | "zone-code" | "concrete-code";
  via: "use-walk" | "zone" | "cites";
  why: string;
}

/** The codes the site brings in, beyond what the clause text names. */
export function walk(zone: Zone | null, use: UseLabel | null): WalkEdge[] {
  const edges: WalkEdge[] = [];
  if (zone) {
    edges.push({ id: "IS 1893 (Part 1)", role: "zone-code", via: "zone", why: `Zone ${zone} from Annex E` });
  }
  const mandatory = zone !== null && USE_CODE.scope.mandatoryZones.includes(zone);
  if (use?.rcBuilding && mandatory) {
    edges.push({
      id: "IS 13920",
      role: "use-code",
      via: "use-walk",
      why: `From the use, not the text. RC ${use.label} in Zone ${zone}, cl 1.1.1`,
    });
    // The detailing code sends design back to the concrete code it cites.
    if (standard("IS 13920").cites.some((c) => c.id === "IS 456")) {
      edges.push({ id: "IS 456", role: "concrete-code", via: "cites", why: "Cited by IS 13920 for design" });
    }
  }
  return edges;
}

export function useCodeApplies(zone: Zone | null, use: UseLabel | null): boolean {
  return walk(zone, use).some((e) => e.role === "use-code");
}
