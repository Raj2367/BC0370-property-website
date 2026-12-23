# Performance Results — BC0370 Property Website

## Test Environment
- OS: Windows (win32)
- Node.js: v26.15.0
- PostgreSQL 16 (Docker, healthy)
- Redis 7 (Docker, healthy)
- Next.js 16.5.3 (Turbopack), production build

## Database Query Performance
- Baseline N+1: 41 SQL queries, 52.29 ms (scripts/baseline-n-plus-one.ts).
- Optimized (getAvailableProperties, single parameterized query): 1 SQL query, 36.33 ms (40 properties).
- Query count reduction: 41 → 1 (97.6% fewer queries).

## Redis Cache Performance
- Cache miss (DB-backed fetch): 1 PG query, 36.33 ms.
- Cache hit (Redis-backed fetch): 0 PG queries, 1.73 ms.
- Cache hit avoids the PostgreSQL listing query entirely.

## Cache Invalidation
- Available → sold: sold property absent on next fetch, 1 PG query, 3.88 ms fetch, 14.95 ms total (explicit SCAN-based invalidation, not TTL).
- Sold → available: property present again on next fetch.
- Same-status update: no invalidation (cache hit, 0 PG queries).
- Multiple listing limits (40 and 5): both keys invalidated.
- Redis failure: DB update preserved (status changed to sold), invalidation error logged.

## Image Optimization
- Original PNGs: 8 files, 19.36 MB (20,295,710 bytes).
- Optimized WebPs: 8 files, 0.91 MB (957,520 bytes).
- Reduction: 95.28%.
- Listing page references WebP assets (property-0X.webp).

## Page Performance
- Production build completed successfully (next build, 2.9s compile, TypeScript 5.0s).
- Browser-based Lighthouse/Core Web Vitals not available in this environment.
- Server response time distinguished from browser page-load metrics; only server-side timings recorded.

## Limitations
- No Lighthouse or Core Web Vitals scores captured (tooling unavailable).
- Timings are single-run, local Docker environment; not production-grade benchmarks.
- Milestone 6 is committed as a7534a4, Milestone 7 as 597d8be, and this performance report as 6d6094e.
- The original PNG files remain untracked local source assets (public/properties/property-0X.png).
