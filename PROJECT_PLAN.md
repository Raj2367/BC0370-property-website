# PROJECT_PLAN

Small milestones for the one-day demonstration.

## Milestone 1 — Documentation and repository initialization
- Create README.md, PROJECT_PLAN.md, PROGRESS.md
- Create docs/REQUIREMENTS.md, docs/ARCHITECTURE.md, docs/MEASUREMENTS.md
- Review and finalize documentation
- Commit suggestion: `docs: initialize project documentation`

## Milestone 2 — Scaffold and data
- Initialize Next.js App Router project with TypeScript
- Add synthetic property data seed script
- Commit suggestion: `feat: scaffold Next.js app and synthetic property data`

## Milestone 3 — Reproducible baseline demonstration
- Demonstrate 41 database queries for 40 properties (N+1 problem)
- Demonstrate stale cached listing after a property is sold/changed
- Demonstrate oversized image delivery to small mobile devices
- Record baseline page load time locally
- Commit suggestion: `chore: record reproducible baseline before optimization`

## Milestone 4 — Database and cache layer
- Add PostgreSQL schema for properties (Docker Compose)
- Add Redis client for listing cache
- Implement Redis cache-aside for listings
- Commit suggestion: `feat: add PostgreSQL schema and Redis cache`

## Milestone 5 — Listings page with N+1 fix
- Build listings route handler with joined/eager-loaded query (one query for 40 flats)
- Server-render listing page
- Commit suggestion: `fix: eliminate N+1 queries on listings page`

## Milestone 6 — Images
- Add responsive/optimized image component
- Commit suggestion: `feat: add responsive optimized images`

## Milestone 7 — Cache invalidation
- Centralized cache invalidation on property update/sale after database transaction succeeds
- Commit suggestion: `feat: centralize cache invalidation on property changes`

## Milestone 8 — Tests and measurements
- Add Jest tests for listings query and cache invalidation
- Record optimized measurements against targets
- Commit suggestion: `test: add Jest tests and measurement results`
