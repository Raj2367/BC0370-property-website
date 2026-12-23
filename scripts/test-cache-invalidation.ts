import { redis } from "../src/lib/redis";
import { pool } from "../src/lib/db";
import {
  getCachedAvailableProperties,
  buildAvailablePropertiesCacheKey,
  updatePropertyStatus,
  invalidateAvailablePropertiesCache,
} from "../src/lib/property-service";

async function main() {
  const KEY40 = buildAvailablePropertiesCacheKey(40);
  const KEY5 = buildAvailablePropertiesCacheKey(5);

  let pgQueryCount = 0;
  const origQuery = pool.query.bind(pool);
  (pool as unknown as { query: (...args: unknown[]) => unknown }).query = (...args: unknown[]) => {
    pgQueryCount += 1;
    return origQuery(...(args as Parameters<typeof origQuery>));
  };

  let failures = 0;
  const check = (cond: boolean, msg: string) => {
    if (cond) console.log(`PASS: ${msg}`);
    else {
      failures += 1;
      console.error(`FAIL: ${msg}`);
    }
  };

  // pick an available property to mutate
  const pickRes = await origQuery(
    "SELECT id FROM properties WHERE status = 'available' ORDER BY created_at DESC LIMIT 1"
  );
  const propertyId = pickRes.rows[0].id as string;

  // original status
  const origStatusRes = await origQuery("SELECT status FROM properties WHERE id = $1", [propertyId]);
  const originalStatus = origStatusRes.rows[0].status as "available" | "sold";

  try {
    if (!redis.isOpen) await redis.connect();
    await redis.del(KEY40);
    await redis.del(KEY5);

    // record available count
    const countRes = await origQuery("SELECT COUNT(*)::int AS c FROM properties WHERE status = 'available'");
    const availableCount = countRes.rows[0].c as number;
    check(availableCount >= 1, "available count recorded");

    // populate caches
    await getCachedAvailableProperties(40);
    await getCachedAvailableProperties(5);

    // Case A: available -> sold invalidates
    pgQueryCount = 0;
    await updatePropertyStatus(propertyId, "sold");
    pgQueryCount = 0;
    const afterSold = await getCachedAvailableProperties(40);
    check(pgQueryCount === 1, "A: available->sold triggers cache miss on next fetch");
    check(!afterSold.some((p) => p.id === propertyId), "A: sold property absent from listings");

    // Case F: cache repopulated
    check((await redis.exists(KEY40)) === 1, "F: cache repopulated after invalidation");

    // Case B: sold -> available invalidates
    pgQueryCount = 0;
    await updatePropertyStatus(propertyId, "available");
    pgQueryCount = 0;
    const afterAvail = await getCachedAvailableProperties(40);
    check(pgQueryCount === 1, "B: sold->available triggers cache miss on next fetch");
    check(afterAvail.some((p) => p.id === propertyId), "B: property present again");

    // Case C: same status does not invalidate
    await getCachedAvailableProperties(40); // populate
    pgQueryCount = 0;
    await updatePropertyStatus(propertyId, "available"); // same status
    pgQueryCount = 0;
    await getCachedAvailableProperties(40);
    check(pgQueryCount === 0, "C: same-status update does not invalidate (cache hit)");

    // Case D: different limits invalidated
    await getCachedAvailableProperties(40);
    await getCachedAvailableProperties(5);
    await updatePropertyStatus(propertyId, "sold");
    check((await redis.exists(KEY40)) === 0, "D: limit 40 key invalidated");
    check((await redis.exists(KEY5)) === 0, "D: limit 5 key invalidated");
    // restore
    await updatePropertyStatus(propertyId, "available");

    // Case E: Redis invalidation failure does not undo DB update
    await getCachedAvailableProperties(40);
    const origScan = redis.scan.bind(redis);
    const origDel = redis.del.bind(redis);
    (redis as unknown as { scan: unknown }).scan = () => Promise.reject(new Error("simulated redis scan failure"));
    (redis as unknown as { del: unknown }).del = () => Promise.reject(new Error("simulated redis del failure"));

    await updatePropertyStatus(propertyId, "sold");
    const dbStatus = await origQuery("SELECT status FROM properties WHERE id = $1", [propertyId]);
    check(dbStatus.rows[0].status === "sold", "E: DB update preserved despite Redis failure");

    (redis as unknown as { scan: unknown }).scan = origScan;
    (redis as unknown as { del: unknown }).del = origDel;
    // restore status
    await updatePropertyStatus(propertyId, "available");
  } finally {
    // restore original status
    await origQuery("UPDATE properties SET status = $2, updated_at = NOW() WHERE id = $1", [
      propertyId,
      originalStatus,
    ]);
    await invalidateAvailablePropertiesCache().catch(() => {});

    try {
      if (redis.isOpen) await redis.quit();
    } catch {}
    await pool.end();
  }

  if (failures > 0) {
    console.error(`\n${failures} check(s) failed`);
    process.exitCode = 1;
  } else {
    console.log("\nAll invalidation checks passed");
  }
}

main();
