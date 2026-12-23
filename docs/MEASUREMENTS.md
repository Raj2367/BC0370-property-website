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
| Page load time | Not measured | — |
| Database queries for 40 flats | 41 total (1 initial query + 40 individual property queries) | Locally reproduced N+1 baseline via scripts/baseline-n-plus-one.ts |
| N+1 baseline execution time | ~51 ms | Locally reproduced via scripts/baseline-n-plus-one.ts; environment-specific result |
| Time to remove sold property from cache | Not measured | — |
| Time to display changed property details | Not measured | — |

## Test conditions (to be applied when measuring)

- Property count: 40 flats
- Device/network profile: to be defined (desktop and small mobile)
- Cache state: cold and warm
- Repetitions: to be defined
- Measurement method: to be defined

## Optimized results (to be filled in during testing)

| Metric | Value | Target | Met? |
|--------|-------|--------|------|
| Page load time | Not measured | under 2.5 seconds | — |
| Database queries for 40 flats | Not measured | ~1 | — |
| Time to remove sold property from cache | Not measured | within 10 seconds | — |
| Time to display changed property details | Not measured | within 10 seconds | — |

No measured results are recorded yet. Do not invent results; fill in during implementation testing.
