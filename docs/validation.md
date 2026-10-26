# Validation

Run everything with `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:coverage && pnpm build`.
CI runs the same steps on every push, plus `pnpm audit`, a gitleaks secret scan, and a Docker image build that answers a smoke test of `/api/check` and `/api/metrics`.
`pnpm check:fresh` runs install, tests, derive and build in a fresh clone.

| Check | Where | What it proves |
|---|---|---|
| 66 Table 3 tests | `engine/test/table3.test.ts` | Each IS 1786 Table 3 entry matches a second, independent typing from the amendment |
| Parser cases | `engine/test/parse.test.ts` | Open-ended and named grades, Part numbers, the make phrase, Hindi and old English city names |
| Solver cases | `engine/test/solve.test.ts` | Fe 550D passes on 14.5 exactly, Fe 500S stays "not guaranteed" on the ratio cap and fails overstrength at 650, one gap closes per fix, the final clause does not depend on fix order |
| Data schemas | `engine/test/schemas.test.ts` | Every typed file parses, and a misspelt key, an unknown grade or zone, an `http` source, a bad date or a malformed standard id fails with the file and the field |
| Derived schemas | `engine/test/derived-schemas.test.ts` | The four derived files parse unchanged, and a missing story number, an unknown key, a similarity above 1, a backwards span or an allied row outside the four groups fails |
| Story numbers | `engine/test/story.test.ts` | The hero numbers in `stats.json`, and that `stats.json` matches a fresh derive within a float tolerance |
| Match file | `engine/test/match.test.ts` | IS 1786 ranks as the product with the citation stripped from the query, the Hindi site reads as a school, unrelated inputs land in "not in our catalogue" |
| Rule checks and fixes | `engine/test/checks.test.ts`, `fixes.test.ts` | Every IS 13920 check for every admitted grade, `chooseGrade`, how fixes are built for other clauses, and how applied fixes merge into tracked changes |
| Scene directors | `web/test/scenes.test.ts`, `story.test.ts` | What each film scene shows by a given second, and the story numbers `summary()` reports for the recorder |
| Check route | `web/test/check.test.ts` | `POST /api/check` gives the workspace's numbers on the sample, closes every gap with every fix, reads Hindi city names, skips IS 13920 for a warehouse or Zone II, and answers 400, 413, 415 or 422 with the field or reason for each bad request |
| Render errors | `web/test/errors.test.ts` | A page render error logs one error line with its digest, route and request id, keeps the query string and cookies out, and the hook does nothing in the edge runtime |
| Metrics | `web/test/metrics.test.ts` | Each answered request counts under its route, method and status, latency lands in the right buckets, a thrown handler counts as a 500, process metrics are exposed, and the registry stays one across module reloads |
| Health route | `web/test/health.test.ts` | `GET /api/health` answers 200 with the catalogue size and a request id |
| Server logging | `web/test/log.test.ts`, `http.test.ts` | One JSON line per request with level, status and duration, 4xx at warn and 5xx at error, a thrown handler answers a JSON 500 that leaks no message, and a caller's request id is kept only when it is safe |
| Grade strip | `web/test/grade-strip.test.tsx` | Eight columns before the fix pass, the Fe 700 worst case, and Fe 500D as the one grade left after it |
| Read stage | `web/test/read-stage.test.tsx` | The parsed fields, the site chips with the Hindi city name, the nine-row edition timeline and the ranked standards, each hidden until its state reveals it |
| Fix stage | `web/test/fix-stage.test.tsx` | Six open gaps with Apply buttons, ticks and Reject once fixes apply, tracked deletions and insertions with their citation chips, the counters and the QCO card |
| Allied and export | `web/test/allied-export.test.tsx` | Nine allied rows in four groups with two newer editions in amber, the exported clause before and after every fix, and the closing scenes |
| Film numbers | `web/test/film-summary.test.ts` | Each film scene reports a story number only from the second its view shows it |
| Scene 01 parts | `web/test/world-cutaway.test.tsx` | The frame drawing in, ties kept out of the joint, the red bar, and the specimen necking as it is pulled |
| Security headers | `web/test/security-headers.test.ts` | nosniff, frame denial, referrer and permissions policies on every path, no powered-by banner |
| Private names guard | `scripts/private-names.test.ts` | Which env values count as private, whole-word matching for short terms in Latin and Devanagari, and regex characters treated as text |

## Matching, measured

On the sample clause, with the cited standard removed from the query, IS 1786 scores 0.72.
The next product specifications score 0.56 for stainless bars, 0.55 for galvanized bars, 0.51 for couplers and 0.47 for epoxy-coated bars, and the app shows them as near misses.
IS 13920 scores 0.33 by text alone, which is why the site walk, not similarity, brings it in.
The Hindi site text scores 0.79 against "school building", ahead of 0.66 for "government office building".
"Office chairs" scores 0.13 at best and "LED street light fittings" 0.23, both under the 0.45 threshold.
