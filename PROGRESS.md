# PROGRESS

## Milestone status

| Milestone | Status |
|-----------|--------|
| 1. Documentation and repository initialization | DONE |
| 2. Scaffold and data | DONE |
| 3. Reproducible baseline demonstration | PARTIAL |
| 4. Database and cache layer | DONE |
| 5. Listings page with N+1 fix | DONE |
| 6. Images | DONE |
| 7. Cache invalidation | DONE |
| 8. Tests and measurements | DONE |

### Milestone 1 — Documentation and repository initialization
DONE. Documentation and repository initialization committed and pushed.

### Milestone 2 — Scaffold and data
DONE. Next.js scaffold, Docker Compose, PostgreSQL schema and synthetic seed data committed.

### Milestone 3 — Reproducible baseline demonstration
PARTIAL.
- N+1 baseline script implemented and verified: 41 queries for 40 properties.
- Local baseline execution time: approximately 51 ms.
- Stale-cache and oversized-image baselines not separately measured.
- Page-load timing baseline not measured.

### Milestone 4 — Database and cache layer
DONE.
- Reusable PostgreSQL connection pool and Redis client implemented.
- Property repository retrieves available properties with one SQL query.
- Redis cache-aside implemented with 8-second TTL.
- Cache miss, cache hit, TTL, Redis failure fallback and malformed JSON recovery verified.

### Milestone 5 — Listings page with N+1 fix
DONE. Server-rendered listing page uses getAvailableProperties (single query).

### Milestone 6 — Images
DONE. Eight WebP assets integrated via next/image with responsive sizes.

### Milestone 7 — Cache invalidation
DONE. updatePropertyStatus with SCAN-based invalidation; same-status no-op; Redis failure handling.

### Milestone 8 — Tests and measurements
DONE.
- Verification scripts (baseline-n-plus-one, test-cache-invalidation, test-property-cache, test-property-repository, test-db-connection, test-redis-connection) implemented and run against local Docker services.
- performance-results.md recorded with measured database, cache, invalidation, and image results.
- Jest configured with npm test script; ts-jest transform and Node test environment.
- 9 Jest regression tests pass (property-service.test.ts): sold-flat disappearance after cache invalidation, price/title/status-change invalidation, nonexistent property no invalidation, unchanged values no invalidation, Redis failure preserves DB update, updatePropertyStatus delegation, cache hit avoids DB query.
- Lint, TypeScript typecheck, and production build all pass.
- Limitations: Jest tests mock PostgreSQL and Redis; no real-database integration tests. No frontend UI calls PATCH /api/properties/[id]. Already-open listing pages do not auto-refresh. Browser page-load target under 2.5s unverified.
