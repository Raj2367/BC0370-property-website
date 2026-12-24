# ARCHITECTURE

## Components

- Next.js App Router (TypeScript, React) — UI and page routing, server rendering
- Next.js Node.js runtime — page server components
- PostgreSQL — property records
- Redis — short-lived listing cache
- Docker Compose — PostgreSQL and Redis
- Tailwind CSS — styling

## Responsibilities

- Next.js App Router: server-render listing page; deliver responsive images
- PostgreSQL: store synthetic property records
- Redis: cache listing pages with 8-second TTL
- Cache invalidation: centralized function called after property status update to purge affected listing cache keys
- Images: next/image serving WebP assets with device-appropriate sizes

## Data flow — Redis cache-aside

1. User requests listings page
2. Application checks Redis for a cached listing result (properties:available:{limit})
3. On a cache hit, return cached data and render
4. On a cache miss, query PostgreSQL with a single query
5. Cache the result in Redis with 8-second TTL, then render
6. Redis failures fall through to PostgreSQL

## Cache invalidation strategy

- updatePropertyStatus compares current status; same status is a no-op
- On status change, update DB then invalidate via SCAN MATCH properties:available:*
- Both available→sold and sold→available transitions invalidate cache
- Redis invalidation failure is logged; DB update preserved

## Key design decisions

- Next.js App Router with server components
- next/image with responsive sizes for WebP assets
- Single query (WHERE status='available') to eliminate N+1
- Centralized invalidation rather than per-page TTL reliance
- Synthetic property data only
- Docker Compose for local PostgreSQL and Redis
