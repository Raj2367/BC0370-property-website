# ARCHITECTURE

## Components

- Next.js App Router (TypeScript, React) — UI and page routing, server rendering
- Next.js Node.js runtime — page server components and API routes
- PATCH /api/properties/[id] — property update API route
- PostgreSQL — property records
- Redis — short-lived listing cache
- Docker Compose — PostgreSQL and Redis
- Tailwind CSS — styling
- Jest — automated unit tests

## Responsibilities

- Next.js App Router: server-render listing page; deliver responsive images
- PATCH /api/properties/[id]: validate and apply property field updates (title, description, city, price, bedrooms, status, image_url)
- PostgreSQL: store synthetic property records
- Redis: cache listing pages with 8-second TTL
- Cache invalidation: SCAN MATCH properties:available:* purge after any actual property change
- Images: next/image serving WebP assets with device-appropriate sizes

## Data flow — Redis cache-aside

1. User requests listings page
2. Application checks Redis for a cached listing result (properties:available:{limit})
3. On a cache hit, return cached data and render
4. On a cache miss, query PostgreSQL with a single query
5. Cache the result in Redis with 8-second TTL, then render
6. Redis failures fall through to PostgreSQL

## Data flow — property update (PATCH /api/properties/[id])

1. Client sends PATCH request with JSON body containing permitted fields
2. Route handler validates body: object type, allowed fields only, per-field type/value constraints
3. Service layer fetches current property; returns null if property does not exist
4. Service layer compares supplied values against current values; skips UPDATE if no actual change
5. Repository executes parameterized SQL UPDATE with column names from an explicit whitelist
6. If any value changed, Redis listing cache keys are invalidated via SCAN MATCH properties:available:*
7. Redis invalidation failure is logged but does not undo the database update
8. Updated property is returned to the client

## Cache invalidation strategy

- updateProperty compares current and new values; unchanged values are a no-op with no invalidation
- Nonexistent properties return null with no invalidation
- On actual change, update DB then invalidate via SCAN MATCH properties:available:*
- All field changes invalidate cache: title, description, city, price, bedrooms, status, image_url
- Both available→sold and sold→available transitions invalidate cache
- Redis invalidation failure is logged; DB update preserved
- 8-second TTL remains as a safety margin below the 10-second freshness requirement

## Key design decisions

- Next.js App Router with server components and API routes
- next/image with responsive sizes for WebP assets
- Single query (WHERE status='available') to eliminate N+1
- Parameterized SQL with whitelisted column names for safe dynamic updates
- Centralized invalidation rather than per-page TTL reliance
- Synthetic property data only
- Docker Compose for local PostgreSQL and Redis
- Jest with ts-jest for unit tests; repository and Redis are mocked

## Known limitations

- No frontend UI calls PATCH /api/properties/[id]; property updates require a direct API call
- Already-open listing pages do not automatically refresh after a property update
- No live updates through polling or WebSockets
- Browser page-load target below 2.5 seconds remains unverified; server-side timings only
- Jest tests mock PostgreSQL and Redis; no real-database integration tests
