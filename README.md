# BC0370 – Property Website

A property listing website built with Next.js, React, TypeScript, Node.js, PostgreSQL, Redis, and Tailwind CSS. Demonstrates N+1 query elimination, Redis cache-aside with invalidation, and responsive WebP image delivery.

## Status

Implementation complete and pushed to GitHub (main). See PROGRESS.md and PROJECT_PLAN.md.

## Features

- Browse available property listings (synthetic data only)
- Server-rendered listing page with single-query data fetch (no N+1)
- Redis cache-aside with 8-second TTL and SCAN-based invalidation
- Responsive WebP images served per device size
- Graceful fallback when Redis is unavailable
- PATCH /api/properties/[id] to update property fields (title, description, city, price, bedrooms, status, image_url)
- Automated Jest regression tests for property service cache invalidation

## Technology stack

- Next.js 16.5.3 App Router (TypeScript, React 19, Turbopack)
- PostgreSQL 16 (Docker Compose) — property records
- Redis 7 (Docker Compose) — short-lived listing cache
- Tailwind CSS 4
- ESLint

## Project structure

- src/app — App Router pages and layout
- src/app/api/properties/[id] — PATCH property update route
- src/lib — db, redis, property-repository, property-service
- src/lib/__tests__ — Jest regression tests
- db — schema.sql, seed.sql
- scripts — baseline and verification scripts
- docs — requirements, architecture, measurements, performance results
- public/properties — WebP assets (PNG sources untracked)

## Setup and execution

1. Copy .env.example to .env and set POSTGRES_PASSWORD.
2. Start services: docker compose up -d
3. Install dependencies: npm install
4. Run dev server: npm run dev
5. Build: npm run build
6. Lint: npm run lint
7. Test: npm test
8. Seed database: apply db/schema.sql and db/seed.sql

## Data policy

Only synthetic property data is used. Never use real client or personal data.
