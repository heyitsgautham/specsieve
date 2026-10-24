// Semantic matching, Node only. Embeds the catalogue's titles and scopes, the clause and the
// site text with a multilingual sentence model, and ranks standards by cosine similarity.
// Runs at build time, so the browser and the recorder never wait on a model.
import path from "node:path";
import { env, pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
import { CATALOGUE, SAMPLE, USE_LABELS, parseClause, readSite, walk } from "../core";
import type { MatchFile, MatchHit, MatchResult, StandardRecord, UseScore } from "../types";
import { ROOT } from "./paths";
import { fetchModel, modelPresent } from "../../../scripts/fetch-model";

export const MODEL = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
/** Below this best similarity, the input is about something the catalogue does not hold. */
export const THRESHOLD = 0.45;
/** Product specifications below this similarity stay off the near-miss list. */
const NEAR_MISS_FLOOR = 0.3;

// Load only from data/local/models, filled by scripts/fetch-model.ts, never over the network.
env.localModelPath = path.join(ROOT, "data/local/models");
env.allowRemoteModels = false;

let extractor: FeatureExtractionPipeline | null = null;

export async function embed(texts: string[]): Promise<number[][]> {
  if (!extractor && !modelPresent()) fetchModel();
  extractor ??= (await pipeline("feature-extraction", MODEL, { dtype: "q8" })) as FeatureExtractionPipeline;
  const out = await extractor(texts, { pooling: "mean", normalize: true });
  return out.tolist() as number[][];
}

export const cosine = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const round = (v: number) => Math.round(v * 1000) / 1000;

/** What a standard is about, in words. The IS number stays out, so matching rests on meaning. */
export const catalogueText = (s: StandardRecord) => `${s.title}. ${s.scope}`;

/** The clause without the standard it cites, so the match never leans on the number. */
export function queryText(clause: string): string {
  return clause
    .replace(/,?\s*conforming to IS\s*[\d\s()Part]+:\s*\d{4}/gi, "")
    .replace(/^\s*\d+(\.\d+)*\s*/, "")
    .trim();
}

function rank(query: number[], vecs: Map<string, number[]>, extra: { id: string; role: MatchHit["role"]; via: MatchHit["via"]; why: string }[]): MatchHit[] {
  const sim = (id: string) => round(cosine(query, vecs.get(id)!));
  const products = CATALOGUE.filter((s) => s.aspect === "Product Specification")
    .map((s) => ({ s, similarity: sim(s.id) }))
    .sort((a, b) => b.similarity - a.similarity);
  const hits: MatchHit[] = [];
  const [top, ...rest] = products;
  if (top) {
    hits.push({
      id: top.s.id,
      year: top.s.year,
      title: top.s.title,
      role: "product",
      similarity: top.similarity,
      via: "text",
      why: `Describes the product, ${top.s.product ?? "as named"}`,
    });
  }
  const ROLE_ORDER: MatchHit["role"][] = ["use-code", "zone-code", "concrete-code"];
  for (const e of [...extra].sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role))) {
    const s = CATALOGUE.find((c) => c.id === e.id)!;
    hits.push({ id: s.id, year: s.year, title: s.title, role: e.role, similarity: sim(s.id), via: e.via, why: e.why });
  }
  for (const r of rest) {
    if (r.similarity < NEAR_MISS_FLOOR) continue;
    hits.push({
      id: r.s.id,
      year: r.s.year,
      title: r.s.title,
      role: "near-miss",
      similarity: r.similarity,
      via: "text",
      why: `Close, but for ${r.s.product ?? "another product"}`,
    });
  }
  return hits;
}

export async function matchAll(probes: { id: string; text: string }[]): Promise<MatchFile> {
  const vecsList = await embed(CATALOGUE.map(catalogueText));
  const vecs = new Map(CATALOGUE.map((s, i) => [s.id, vecsList[i]]));
  const useVecs = await embed(USE_LABELS.map((u) => u.label));

  const [siteVec] = await embed([SAMPLE.siteText]);
  const useScores: UseScore[] = USE_LABELS.map((u, i) => ({ id: u.id, label: u.label, similarity: round(cosine(siteVec, useVecs[i])) })).sort(
    (a, b) => b.similarity - a.similarity,
  );

  const site = readSite(SAMPLE.siteText, useScores);
  const edges = walk(site.city?.zone ?? null, site.use);

  const sampleQuery = queryText(SAMPLE.clauseText);
  const [qVec] = await embed([sampleQuery]);
  const best = (q: number[]) => Math.max(...CATALOGUE.map((s) => cosine(q, vecs.get(s.id)!)));
  const sampleBest = round(best(qVec));
  const sample: MatchResult = {
    model: MODEL,
    inputId: SAMPLE.id,
    input: sampleQuery,
    hits: sampleBest >= THRESHOLD ? rank(qVec, vecs, edges) : [],
    outOfCatalogue: sampleBest < THRESHOLD,
    bestSimilarity: sampleBest,
    threshold: THRESHOLD,
  };

  const probeResults: MatchResult[] = [];
  for (const p of probes) {
    const [v] = await embed([p.text]);
    const b = round(best(v));
    probeResults.push({
      model: MODEL,
      inputId: p.id,
      input: p.text,
      hits: b >= THRESHOLD ? rank(v, vecs, []) : [],
      outOfCatalogue: b < THRESHOLD,
      bestSimilarity: b,
      threshold: THRESHOLD,
    });
  }
  return { sample, useScores, probes: probeResults };
}

/** Any text, for `pnpm engine match "<text>"`. */
export async function matchOne(text: string): Promise<MatchResult> {
  const vecsList = await embed(CATALOGUE.map(catalogueText));
  const vecs = new Map(CATALOGUE.map((s, i) => [s.id, vecsList[i]]));
  const q = queryText(text);
  const [v] = await embed([q]);
  const b = round(Math.max(...CATALOGUE.map((s) => cosine(v, vecs.get(s.id)!))));
  const cited = parseClause(text).cited;
  return {
    model: MODEL,
    inputId: cited ? `cites ${cited.id}:${cited.year}` : "query",
    input: q,
    hits: b >= THRESHOLD ? rank(v, vecs, []) : [],
    outOfCatalogue: b < THRESHOLD,
    bestSimilarity: b,
    threshold: THRESHOLD,
  };
}
