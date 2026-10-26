# Contributing

## Set up

```sh
corepack enable
pnpm install --frozen-lockfile
git config core.hooksPath .githooks
```

The hook runs `scripts/private-names.ts --staged` before every commit.
It reads the names to keep out from `web/.env.local`, so copy [.env.example](.env.example) there first, or the hook stops the commit and asks for the file.

## Where a change goes

| Change | Place |
|---|---|
| A rule, a check, a fix or the solver | `engine/src/core`, which must stay browser-safe with no Node built-ins |
| Embeddings, the CLI, writing derived files | `engine/src/node` |
| A standard, a table value, an order | `data/`, with its source and a checked-on date in [docs/sources.md](docs/sources.md) |
| Anything on screen | `web/components`, reading numbers only through `web/lib/engine.ts` |
| An API route | `web/app/api/<name>/route.ts`, wrapped in `route()` from `web/lib/server/http.ts` so it logs, counts and answers errors as JSON, with any request schema in zod under `web/lib/server` |
| A new data file | `data/`, plus a strict schema in `engine/src/core/schemas.ts` that `data.ts` parses it through |

Never edit `data/derived/*.json` by hand.
Change the engine or the data, then run `pnpm engine derive`, or `pnpm engine build` when the change touches matching.
`engine/test/story.test.ts` fails when the committed `stats.json` drifts from a fresh derive.

## Before you push

Run the same checks CI runs.

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:coverage
pnpm build
```

`pnpm format` fixes formatting.
`pnpm check:fresh` runs install, tests, derive and build in a fresh clone, for a change to the setup itself.
A change to behavior lands with the test that proves it, in `engine/test`, `web/test` or beside a script in `scripts/`.
Coverage fails under 90 % of lines, functions and statements, or 75 % of branches.

## Commits

Write commit subjects as `type(scope): subject`, for example `fix(recording): step the clock in whole milliseconds`.
Keep each commit to one change that builds and passes on its own.

## Dependencies

Every direct dependency in the three `package.json` files is pinned to the exact version `pnpm-lock.yaml` resolves, and `.npmrc` sets `save-exact=true` so `pnpm add` pins new ones the same way.
Add a runtime dependency to the package that imports it, `engine/` or `web/`, never to the root.
Dependabot opens weekly pull requests for npm packages and GitHub Actions, grouping minor and patch updates.
It holds `@types/node` at the Node major that CI and the Docker image run.
CI fails on any high or critical advisory from `pnpm audit`.
