# MEASUREMENTS

## Assignment targets

- Page load under 2.5 seconds
- Sold property removed within 10 seconds
- Changed property details displayed within 10 seconds
- 40 flats listed with ~1 database query (no N+1)

## Assignment-provided client baseline

| Metric | Value | Source |
|--------|-------|--------|
| Page load time | 9 seconds | Supplied by the assignment scenario; not independently measured by us |

This is a scenario-provided figure, not a locally reproduced measurement.

## Locally measured baseline

| Metric | Value | Source |
|--------|-------|--------|
| Database queries for 40 flats | 41 total (1 initial + 40 individual) | scripts/baseline-n-plus-one.ts |
| N+1 baseline execution time | ~51 ms | scripts/baseline-n-plus-one.ts (environment-specific) |
| Page load time | Not measured | — |

## Optimized results

| Metric | Value | Target | Met? |
|--------|-------|--------|------|
| Database queries for 40 flats | 1 | ~1 | Yes |
| Cache miss fetch (40 properties) | 36.33 ms | — | — |
| Cache hit fetch | 1.73 ms (0 PG queries) | — | — |
| Available→sold invalidation total | 14.95 ms | within 10 s | Yes |
| Image size reduction | 95.28% (19.36 MB → 0.91 MB) | — | — |
| Page load time (browser) | Not measured | under 2.5 s | Unverified |
| Jest regression tests | 9 passed | — | Yes |
| Lint | passed | — | Yes |
| TypeScript typecheck | passed | — | Yes |
| Production build | passed | — | Yes |

Server-side timings only; no browser/Lighthouse measurement available.

## Test limitations

- Jest tests mock PostgreSQL and Redis dependencies; no real-database integration tests
- No frontend UI calls PATCH /api/properties/[id]
- Already-open listing pages do not automatically refresh
- No live updates through polling or WebSockets
- Browser page-load target below 2.5 seconds remains unverified
