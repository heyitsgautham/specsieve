# Data dictionary

All types live in `engine/src/types.ts`.
`engine/src/core/data.ts` parses every typed file through a zod schema in `engine/src/core/schemas.ts` when it loads.
A misspelt key, a missing source, an unknown grade or zone, or a number typed as text fails with the file and the field, such as `data check failed: is1786-table3.json rows[2].grade`.
`engine/src/core/derived.ts` parses the four derived files through the schemas in `engine/src/core/derived-schemas.ts` the same way, so a derived file left stale by a type change fails the tests and the build instead of rendering `undefined`.

| File | Holds | Typed or derived |
|---|---|---|
| `data/standards/*.json` | One record per standard, with title, edition, editions, amendments, what it cites, what cites it, a scope we wrote for matching, and its source | Typed |
| `data/tables/is1786-table3.json` | IS 1786 Table 3 as Amendment 3 substituted it, 11 grades by 6 fields | Typed from the amendment's page image |
| `data/tables/is13920-rules.json` | IS 13920 cl 1.1.1 scope and the five steel rules of cl 5.3.1 and 5.3.2 | Typed |
| `data/tables/is1893-cities.json` | 18 towns from IS 1893 (Part 1):2016 Annex E, with zone, Z and Hindi names | Typed |
| `data/tables/use-labels.json` | Use labels the site text is matched against | Written by us |
| `data/orders/steel-qco-2024.json` | The Steel and Steel Products (Quality Control) Order, 2024, serial 11 | Typed |
| `data/samples/clause-4-2.json` | The sample clause and the Hindi site text | Written by us, tagged as a sample |
| `data/samples/probes.json` | Other inputs matched at build time, including unrelated ones | Written by us |
| `data/derived/match.json` | Ranked hits for the sample, use scores, probe results | Derived by `pnpm engine build` |
| `data/derived/analysis.json` | The parsed clause and the site reading | Derived |
| `data/derived/allied.json` | Allied rows with cited and latest editions | Derived |
| `data/derived/stats.json` | Every number the video, README and deck say | Derived |

## Key fields

| Field | Meaning |
|---|---|
| `StandardRecord.year` | Current edition, 0 for a series such as IS 228 |
| `StandardRecord.citedBy` | Reverse edges from BIS Know Your Standards cross-reference data |
| `GradeRow.tsMin` | Table 3 "but TS not less than", null for the S grades |
| `GradeRow.agtOnlyIfPurchaserAsks` | Table 3 footnote 2, "Test, wherever specified by the purchaser" |
| `MatchHit.similarity` | Cosine similarity of normalised mean-pooled embeddings, never a probability |
| `MatchHit.via` | `text` for meaning, `use-walk` for the IS 13920 rule, `zone` for the city table, `cites` for a citation edge |
| `MatchResult.threshold` | 0.45, under which the input counts as not in our catalogue |
