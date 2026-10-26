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

## Requirements

| Tool | Version | Why |
|---|---|---|
| Node.js | 22.18 or newer, CI uses 24 | `package.json` engines |
| pnpm | 10.26.2 | Pinned in `packageManager`, `corepack enable` installs it |
| Docker | Optional | Only for the container run below |

## Install

```sh
corepack enable
pnpm install --frozen-lockfile
```

The install pulls `onnxruntime-node` for the engine's embedding step.
Set `ONNXRUNTIME_NODE_INSTALL_CUDA=skip` to skip its CUDA download, as CI does.

### Fresh clone

`pnpm check:fresh` clones HEAD into a temporary folder and runs install, `pnpm test`, `pnpm engine derive` and `pnpm build` there, so nothing from a working copy helps it pass.
It fails if `pnpm engine derive` changes any committed file in `data/derived`.
Pass a git URL, as in `scripts/fresh-clone-check.sh https://github.com/heyitsgautham/specsieve.git`, to check the published repository instead.

| Command | Network |
|---|---|
| `pnpm install --frozen-lockfile` | The npm registry |
| `pnpm test`, `pnpm engine derive` | None, they read the committed `data/derived/*.json` |
| `pnpm dev`, `pnpm build` | Google Fonts, for the four fonts `next/font` loads in `web/app/layout.tsx` |
| `pnpm engine build`, `pnpm engine match` | Hugging Face, once, for the 118 MB embedding model cached in `data/local/` |

## Run

```sh
pnpm dev               # the workspace on http://localhost:3108
```

The derived files in `data/derived/` are committed, so the app runs without the embedding model.
To rebuild them, run the engine.

```sh
pnpm engine derive                                 # parse, walk and solve again from data/derived/match.json
pnpm engine build                                  # embed and match too, then derive
pnpm engine match "steel rods for RCC columns"     # rank the catalogue for any text
pnpm engine check --city Chennai --use school "TMT bars Fe 500 grade or higher, conforming to IS 1786:1985."
                                                   # check any clause, the same check POST /api/check runs
```

`pnpm engine build` and `pnpm engine match` fetch a 118 MB quantized embedding model into `data/local/` on first run.
`pnpm engine derive` needs no model and reproduces the committed files byte for byte.
The CLI prints results to stdout and logs progress and errors to stderr.
It exits 0 when done, 1 on a failure and 2 on bad usage, and it checks `data/samples/probes.json` before embedding anything.
`pnpm engine check` takes `--city` or `--zone`, `--use` with a label id, `--apply all` or a comma-separated list of fix ids, and `--json` for the full result.
It needs no model, and it exits 1 when the engine refuses the clause, such as text with no grade and no cited standard.

For a production server, run `pnpm build`, then `pnpm start`.
The build fetches the four Google fonts in `web/app/layout.tsx`, so it needs network access.
`GET /api/health` answers `{"status":"ok","standards":17}` while the server is up, and the [API](#api) section lists every route.
The server logs one JSON line per API request to stdout through pino, with a request id, the route, the status and the duration in milliseconds.
Every API response carries that id in `x-request-id`, and a caller's own `x-request-id` is kept when it is 8 to 128 safe characters.
Every response carries `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, a strict referrer policy and a permissions policy that turns off camera, microphone, location and payment, from `web/lib/security-headers.ts`, and no `X-Powered-By` banner.
An error thrown while a page renders reaches `web/instrumentation.ts`, which logs it at error with its stack, the route and the digest Next shows in the browser.

### With Docker

```sh
docker compose up --build
```

Compose builds the image from the `Dockerfile` and serves the app on http://localhost:3108.
The image's health check polls `/api/health`.
CI builds the image and waits for that endpoint on every push.

## API

The server answers three API routes.
Each logs one line per request, counts it in the metrics and returns an `x-request-id` header.

| Route | Answers |
|---|---|
| `GET /api/health` | 200 and `{"status":"ok","standards":17}` while the derived data is present, 503 and `degraded` when it is not |
| `POST /api/check` | The grades a clause admits, the worst case, every check, the open gaps and the fixes that close them |
| `GET /api/metrics` | Prometheus text: `http_requests_total` and `http_request_duration_seconds` by route, method and status, plus Node's process metrics |

`POST /api/check` runs the same engine the workspace runs, on any clause.

```sh
curl -s -X POST http://localhost:3108/api/check \
  -H 'content-type: application/json' \
  -d '{"clauseText":"TMT bars Fe 500 grade or higher, 8 mm to 25 mm dia, conforming to IS 1786:1985, of approved make.","site":{"city":"Chennai","use":"school"}}'
```

That clause admits 8 grades, names Fe 700 as the worst case, opens 6 gaps and offers 6 fixes.

| Field | Type | Meaning |
|---|---|---|
| `clauseText` | string, 1 to 4000 characters | The tender clause |
| `site.city` | string, optional | A town from IS 1893 (Part 1) Annex E, in English, an old English name or Hindi. Sets the zone |
| `site.zone` | `II`, `III`, `IV` or `V`, optional | The seismic zone, for a town the table lacks. Send it or `site.city`, not both |
| `site.use` | a label id, optional | `school`, `hospital`, `housing`, `office`, `bridge`, `warehouse`, `tank` or `road`, from `data/tables/use-labels.json` |
| `applied` | fix ids, optional | Fixes to apply before solving, such as `["fix-grade"]`. The solver applies them in its own order |

IS 13920 checks run only when the zone is III to V and the use is an RC building, as IS 13920 cl 1.1.1 says.
The use comes as a label id because matching free text to a use needs the embedding model, which runs only at build time.

| Status | `error` | When |
|---|---|---|
| 400 | `invalid_json`, `invalid_request` | The body is not JSON or does not match the fields above. `issues` lists each field and what is wrong |
| 413 | `body_too_large` | The body is over 16 KB |
| 415 | `unsupported_media_type` | The content type is not `application/json` |
| 422 | `not_a_steel_clause` | The clause has neither a grade such as `Fe 500` nor a cited standard such as `IS 1786:2008` |
| 422 | `unknown_city` | `site.city` is not in the zone table |
| 422 | `fix_not_available` | `applied` names a fix this clause does not have |
| 500 | `internal` | The server failed. The body carries the request id to find the log line |

## Test

```sh
pnpm test              # every vitest suite, engine and web, from the root
pnpm test:coverage     # the same with V8 coverage and its thresholds
```

Coverage covers `engine/src/core`, `web/lib`, the API routes, the instrumentation hook and the film's story numbers, and fails under 90 % of lines, functions and statements or 75 % of branches.
[docs/validation.md](docs/validation.md) lists what each suite proves.

The checks CI runs on every push and pull request are these.

```sh
pnpm audit --audit-level=high
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:coverage
pnpm build
```

CI also scans the history for secrets with gitleaks and builds the Docker image.

## Environment variables

Every variable is optional.
Copy [.env.example](.env.example) to `web/.env.local` for `pnpm dev`, or to `.env` for `docker compose`.

| Variable | Read by | Default |
|---|---|---|
| `NEXT_PUBLIC_PRODUCT` | `web/lib/brand.ts`, the product name on screen | `SpecSieve` |
| `NEXT_PUBLIC_PS` | `web/lib/brand.ts`, a problem statement ID before the org name | empty |
| `NEXT_PUBLIC_EVENT` | `web/lib/brand.ts`, a short event label | empty |
| `NEXT_PUBLIC_TAGLINE` | `web/lib/brand.ts`, the title card's second line | `See what your spec lets through.` |
| `PRIVATE_TERMS` | `scripts/private-names.ts`, extra terms kept out of commits, split on `\|` | empty |
| `PUBLIC_ENV_KEYS` | `scripts/private-names.ts`, `NEXT_PUBLIC_` keys allowed in commits | `NEXT_PUBLIC_PRODUCT,NEXT_PUBLIC_TAGLINE` |
| `LOG_LEVEL` | `engine/src/node/log.ts` and `web/lib/server/log.ts`, the lowest level logged: `debug`, `info`, `warn` or `error` | `info` |
| `LOG_FORMAT` | `engine/src/node/log.ts`, the engine CLI's `text`, or `json` for one JSON object per line. The web server always logs JSON | `text` |
| `PRIVATE_NAMES_ENV` | `scripts/private-names.ts`, which env file to read the names from | first of `apps/web/.env.local`, `web/.env.local`, `.env.local` |

Next inlines `NEXT_PUBLIC_` values at build time, so change them before `pnpm build` or `docker compose build`.

## Architecture

```
engine/               TypeScript package, the single source of every number
  src/core/           browser-safe parser, site walk, solver, fixes, allied table, zod schemas for data/
  src/node/           embeddings, story numbers, CLI
  test/               one test per IS 1786 Table 3 entry, parser, solver, fixes, checks, schemas, story numbers
web/                  Next.js app, the workspace and the film mode the demo video records
  app/api/            the health, check and metrics routes
  lib/                the app's view of the engine, scene directors, brand names
  lib/server/         pino logging, Prometheus metrics, the request wrapper every route uses, the check schema
  instrumentation.ts  logs page render errors Next catches outside the API routes
  test/               lib, every API route, logging, metrics, and components rendered to static markup
data/                 typed standards, tables, the steel QCO, the sample, and derived JSON
scripts/              model download and the private-names guard
recording/            storyboard and the frame-stepped recorder
docs/                 how it works, sources, limits
```

The engine computes, the web app renders.
`pnpm engine build` writes `data/derived/*.json` in Node, and the browser imports `engine/src/core` and runs the solver live as fixes apply.
ESLint blocks any import of `engine/src/node` from the browser bundle.
[docs/architecture.md](docs/architecture.md) has the data flow.

## Dependencies

The repo is a pnpm workspace with one lockfile, `pnpm-lock.yaml`, for three manifests.
Every direct dependency is pinned to an exact version.

| Manifest | Runtime dependencies | Development tools |
|---|---|---|
| `package.json` | none, it is the workspace root | ESLint, Prettier, Vitest with V8 coverage, Playwright for the recorder |
| `engine/package.json` | `zod`, for the schemas the data files load through | `@huggingface/transformers` for build-time embeddings, `tsx`, TypeScript, ESLint, Vitest |
| `web/package.json` | `next`, `react`, `react-dom`, `three` for the 3D film scene, `radix-ui`, `clsx`, `class-variance-authority` and `tailwind-merge` for the UI, `zod` for request schemas, `pino` for logs, `@prometheus-io/client` for metrics, and the engine | Tailwind CSS, TypeScript, ESLint with `eslint-config-next`, Vitest |

Dependabot proposes updates weekly, and CI runs `pnpm audit --audit-level=high` on every push.

## Docs

- [Architecture](docs/architecture.md)
- [How the solver decides](docs/solver.md)
- [Data dictionary](docs/data.md)
- [Sources](docs/sources.md)
- [Validation](docs/validation.md)
- [Limits and honesty](docs/limits.md)
- [Contributing](CONTRIBUTING.md)

## Credits

GK Dry Run, Saveetha Engineering College, Chennai.
Embeddings use [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) under Apache 2.0, through the ONNX build by Xenova.
Indian Standards belong to the Bureau of Indian Standards.
We cite numbers, titles, table values and clause references, link to the published documents, and ship none of them.

Code under the MIT licence, see [LICENSE](LICENSE).
