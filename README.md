<h1 align="center">SpecSieve</h1>

<p align="center"><em>See what your spec lets through.</em></p>

![Supplier's view of the sample clause, 8 grades admitted, 5 below the 14.5 % line, Fe 700 as the worst case](docs/hero.png)

SpecSieve reads a tender clause the way a supplier will.
It lists every grade the clause admits and the worst one a supplier could ship, and pulls in the limits of the code that governs the building.
Then it rewrites the clause with tracked changes, each citing its source clause.

| On the sample clause for a school in Chennai | Before | After the fix pass |
|---|---|---|
| Grades the clause admits | 8 | 1, Fe 500D |
| Admitted grades below the 14.5 % elongation of IS 13920 cl 5.3.1(a) | 5 | 0 |
| Admitted grades IS 13920 does not permit | 3 | 0 |
| Open gaps | 6 | 0 |
| Edition cited | IS 1786:1985 | IS 1786:2008 with Amendments 1 to 4 |

Working prototype.
The tender clause is a sample we wrote.
Standard numbers, titles, table values and clause limits come from published documents, each cited with a checked-on date in [docs/sources.md](docs/sources.md).
Every number above comes from [data/derived/stats.json](data/derived/stats.json), which the engine writes.

## Run it

```sh
pnpm install
pnpm engine build      # embeds, matches and writes data/derived
pnpm dev               # http://localhost:3108
```

`pnpm engine build` fetches a 118 MB quantized embedding model into `data/local/` on first run.
The derived files are committed, so `pnpm dev` works without it.
Rank the catalogue for any text with `pnpm engine match "steel rods for RCC columns"`.

## Inside

```
engine/        TypeScript package, the single source of every number
  src/core/    browser-safe parser, site walk, solver, fixes, allied table
  src/node/    embeddings, story numbers, CLI
  test/        one test per IS 1786 Table 3 entry, parser, solver, pinned story numbers
web/           Next.js app, the workspace and the film mode the demo video records
data/          typed standards, tables, the steel QCO, the sample, and derived JSON
recording/     storyboard and the frame-stepped recorder
docs/          how it works, sources, limits
```

## Docs

- [Architecture](docs/architecture.md)
- [How the solver decides](docs/solver.md)
- [Data dictionary](docs/data.md)
- [Sources](docs/sources.md)
- [Validation](docs/validation.md)
- [Limits and honesty](docs/limits.md)

## Credits

GK Dry Run, Saveetha Engineering College, Chennai.
Embeddings use [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) under Apache 2.0, through the ONNX build by Xenova.
Indian Standards belong to the Bureau of Indian Standards.
We cite numbers, titles, table values and clause references, link to the published documents, and ship none of them.

Code under the MIT licence, see [LICENSE](LICENSE).
