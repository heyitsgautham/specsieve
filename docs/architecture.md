# Architecture

One TypeScript codebase, with no database and no backend service of its own.
The Next.js server renders the workspace and answers three API routes, `/api/health`, `/api/check` and `/api/metrics`.

| Part | Runs in | Does |
|---|---|---|
| `engine/src/core` | Browser and Node | Parses the clause, walks from the site to the codes, checks every admitted grade, builds and applies fixes, builds the allied table |
| `engine/src/node` | Node only | Embeds the catalogue and the inputs, writes `data/derived/*.json`, prints story numbers |
| `web/` | Browser | The workspace, which runs the solver live as fixes apply or get rejected |
| `web/app/api`, `web/lib/server` | Node, in the Next.js server | `POST /api/check` parses a request with zod and runs `engine/src/core` on it, and every route logs JSON through pino and counts into the Prometheus registry |
| `recording/` | Node with Playwright | Drives the app on a fake clock and writes the demo video |

## Data flow

```
data/standards, data/tables, data/orders, data/samples      typed by hand, each row with a source
        │
        ▼
pnpm engine build
  match.ts   embeds titles and scopes, the clause and the site text      → data/derived/match.json
  story.ts   parses, walks, solves before and after every fix           → analysis.json, allied.json, stats.json
        │
        ▼
web/ imports engine/src/core and data/derived, runs solve() on every change
```

Embeddings run at build time, so the browser never loads a model.
The web app imports only `@specsieve/engine/core`, `types` and `derived`.
ESLint blocks any import of `engine/src/node` from the browser bundle and any Node built-in from `core`.

## Film mode

`/?film=1&view=<scene>` plays one scene of the demo from a director in `web/lib/scenes.ts`.
A director maps seconds to what is on screen, so the recorder's fake clock gives the same frames on every take.
`window.__story` exposes `setView`, `advance` and `summary`, and `summary()` returns the story numbers on screen at that moment.

## Names kept out of the public repo

`web/lib/brand.ts` reads display names from `web/.env.local`, which git ignores.
`scripts/private-names.ts` fails a commit that would publish one of them, through `.githooks/pre-commit`.
Enable it once per clone with `git config core.hooksPath .githooks`.
