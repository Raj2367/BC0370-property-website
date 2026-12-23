# ARCHITECTURE

## Planned vs implemented

This document describes the planned architecture. No application source code is implemented yet. All items below are planned unless explicitly marked as implemented (none are implemented at this stage).

## Components

- Next.js App Router (TypeScript, React) — UI and page routing, server rendering
- Next.js Node.js runtime route handlers — backend operations
- PostgreSQL — property records
- Redis — short-lived listing cache
- Jest — automated tests
- Docker Compose — PostgreSQL and Redis (planned)

## Responsibilities

- Next.js App Router: server-render listing and property pages; deliver responsive images
- Route handlers: create, update, and mark properties as sold
- PostgreSQL: store synthetic property records
- Redis: cache listing pages with short TTL
- Cache invalidation: central function called after every property update/sale database transaction succeeds to purge affected listing cache keys
- Images: responsive/optimized image component serving device-appropriate sizes
- Jest: test listings query count and cache invalidation behavior

## Data flow — Redis cache-aside

1. User requests listings page
2. Application checks Redis for a cached listing result
3. On a cache hit, return the cached data and render
4. On a cache miss, query PostgreSQL with a single joined/eager-loaded query
5. Cache the result in Redis with a short TTL, then render

## Cache invalidation strategy

- A centralized invalidation function is invoked on every property update or sale
- Selling a property removes it from active listings; updating a property refreshes its latest information
- Both operations invalidate affected listing cache keys only after the database transaction succeeds
- A short Redis TTL serves as a fallback if invalidation fails; this does not guarantee immediate invalidation without measured evidence

## Key design decisions

- Next.js App Router with Node.js runtime route handlers for backend operations
- Next.js server rendering for listing and property pages
- Responsive image delivery matched to device size
- Single query (joined/eager load) to eliminate the N+1 problem
- Centralized invalidation rather than per-page TTL reliance
- Synthetic property data only
- Docker Compose for local PostgreSQL and Redis
