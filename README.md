# BC0370 – Property Website

One-day FDE bootcamp demonstration project. A property listing website built with Next.js, React, TypeScript, Node.js, PostgreSQL, Redis, and Jest.

## Status

Documentation has been created. Application implementation has not started. No source code, dependencies, Docker files, or Git history exist yet. See PROJECT_PLAN.md and PROGRESS.md for milestones.

## Planned features

- Browse property listings (synthetic data only)
- Responsive, optimized images served per device size
- Cached listing pages via Redis
- Centralized cache invalidation when a property is sold or changed
- Backend route handlers using Next.js Node.js runtime

## Technology stack

- Next.js App Router (TypeScript, React)
- PostgreSQL — property records
- Redis — short-lived listing cache
- Jest — automated tests
- Docker Compose — PostgreSQL and Redis (planned)

## Setup (future)

Setup commands will be added once the project is implemented. Do not run commands that are not implemented in this repository.

## Data policy

Only synthetic property data is used. Never use real client or personal data.
