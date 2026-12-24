# REQUIREMENTS

## Business problem

A property website loads too slowly, performs excessive database queries, serves stale cached pages after a property is sold or changed, and sends full-size photos to small mobile devices.

## Technical failures

- Page load takes 9 seconds — this figure is supplied by the assignment scenario and has not yet been reproduced locally
- Listing 40 flats causes 41 database queries (N+1 problem; should be ~1 query)
- Redis cached pages are not invalidated when a property is sold or changed
- Full-size photos are sent to small mobile devices

## Functional requirements

- Property listings display synthetic property data only
- Listing page loads under 2.5 seconds
- Listing 40 flats uses approximately 1 database query (no N+1)
- A sold property must disappear from active listings within 10 seconds
- A changed but still available property must display its updated details within 10 seconds
- Responsive, device-appropriate images are served
- PATCH /api/properties/[id] updates property fields with validation
- Jest regression tests cover property service cache invalidation behavior

## Non-functional requirements

- Performance: page load under 2.5 seconds
- Performance: sold property removed within 10 seconds
- Performance: changed property details displayed within 10 seconds
- Database: ~1 query for 40 flats
- Data: synthetic property data only, no real client or personal data
- Stack: Next.js, React, TypeScript, Node.js, PostgreSQL, Redis, Jest

## Acceptance criteria

- Page load under 2.5 seconds (measured, not assumed)
- 40 flats listed with ~1 database query
- Sold property removed from active listings within 10 seconds
- Changed property details displayed within 10 seconds
- Images responsive to device size
- Jest regression tests pass for property service cache invalidation (9 tests)
- Only synthetic data used
