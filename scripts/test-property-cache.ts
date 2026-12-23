import { redis } from "../src/lib/redis";
import { pool } from "../src/lib/db";
import { getCachedAvailableProperties, buildAvailablePropertiesCacheKey } from "../src/lib/property-service";

const KEY = buildAvailablePropertiesCacheKey(40);

async function main() {
  let pgQueryCount = 0;
  const origQuery = pool.query.bind(pool);
  (pool as unknown as { query: (...args: unknown[]) => unknown }).query = (...args: unknown[]) => {
    pgQueryCount += 1;
    return origQuery(...(args as Parameters<typeof origQuery>));
  };

  const origConnect = redis.connect.bind(redis);
  const origGet = redis.get.bind(redis);
  const origSet = redis.set.bind(redis);

  let failures = 0;
  const check = (cond: boolean, msg: string) => {
    if (cond) console.log(`PASS: ${msg}`);
    else {
      failures += 1;
      console.error(`FAIL: ${msg}`);
    }
  };

  try {
    if (!redis.isOpen) await redis.connect();
    await redis.del(KEY);

    // Case 1: cache miss
    pgQueryCount = 0;
    const missProps = await getCachedAvailableProperties(40);
    check(missProps.length === 40, "Case1: cache miss retrieves 40 properties");
    check(pgQueryCount === 1, "Case1: one PostgreSQL query on cache miss");
    check((await redis.exists(KEY)) === 1, "Case1: Redis key populated on miss");
    check(typeof missProps[0]?.price === "string", "Case1: price is string (NUMERIC preserved)");
    check(missProps[0]?.created_at instanceof Date, "Case1: created_at is Date");
    check(missProps[0]?.updated_at instanceof Date, "Case1: updated_at is Date");

    // Case 2: cache hit (no PostgreSQL query)
    pgQueryCount = 0;
    const hitProps = await getCachedAvailableProperties(40);
    check(hitProps.length === 40, "Case2: cache hit retrieves 40 properties");
    check(pgQueryCount === 0, "Case2: no PostgreSQL query on cache hit");

    // Case 3: type preservation through the cache
    check(hitProps[0]?.created_at instanceof Date, "Case3: created_at restored to Date from cache");
    check(hitProps[0]?.updated_at instanceof Date, "Case3: updated_at restored to Date from cache");
    check(typeof hitProps[0]?.price === "string", "Case3: price remains string (NUMERIC precision)");

    // Case 4: TTL
    const ttl = await redis.ttl(KEY);
    check(ttl > 0 && ttl <= 8, `Case4: TTL is set and <= 8s (got ${ttl}, intended 8)`);

    // Case 5: Redis failure -> fall back to PostgreSQL
    await redis.disconnect();
    (redis as unknown as { connect: unknown }).connect = () => Promise.reject(new Error("simulated redis outage"));
    (redis as unknown as { get: unknown }).get = () => Promise.reject(new Error("simulated redis outage"));
    (redis as unknown as { set: unknown }).set = () => Promise.reject(new Error("simulated redis outage"));

    pgQueryCount = 0;
    const fallbackProps = await getCachedAvailableProperties(40);
    check(fallbackProps.length === 40, "Case5: Redis failure still returns 40 properties via PostgreSQL");
    check(pgQueryCount === 1, "Case5: one PostgreSQL query used on Redis failure");

    // Restore mocks and reconnect so the client is not left disconnected/mocked before Case 6.
    (redis as unknown as { connect: unknown }).connect = origConnect;
    (redis as unknown as { get: unknown }).get = origGet;
    (redis as unknown as { set: unknown }).set = origSet;
    await redis.connect();

    // Case 6: malformed cached JSON -> fall back to PostgreSQL and repair the cache
    await redis.set(KEY, "{ not valid json", { EX: 8 });

    pgQueryCount = 0;
    const malformedProps = await getCachedAvailableProperties(40);
    check(malformedProps.length === 40, "Case6: malformed cache falls back and returns 40 properties");
    check(pgQueryCount === 1, "Case6: one PostgreSQL query on malformed cache");

    const repaired = await redis.get(KEY);
    let repairedValid = false;
    try {
      const parsed = JSON.parse(repaired ?? "");
      repairedValid = Array.isArray(parsed) && parsed.length === 40;
    } catch {
      repairedValid = false;
    }
    check(repairedValid, "Case6: Redis now contains valid JSON array of 40 properties");
  } finally {
    // Restore original Redis methods even if the simulated-outage test threw.
    (redis as unknown as { connect: unknown }).connect = origConnect;
    (redis as unknown as { get: unknown }).get = origGet;
    (redis as unknown as { set: unknown }).set = origSet;

    // Ensure the Redis client is not left disconnected or mocked during cleanup.
    try {
      if (!redis.isOpen) await redis.connect();
    } catch {
      // ignore reconnect attempts during cleanup
    }
    try {
      await redis.quit();
    } catch {
      // ignore cleanup errors
    }
    await pool.end();
  }

  if (failures > 0) {
    console.error(`\n${failures} check(s) failed`);
    process.exitCode = 1;
  } else {
    console.log("\nAll checks passed");
  }
}

main();
