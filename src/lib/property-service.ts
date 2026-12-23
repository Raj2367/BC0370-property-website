import { redis } from "./redis";
import { getAvailableProperties, Property } from "./property-repository";

// TTL of 8 seconds leaves a safety margin below the assignment's 10-second
// freshness requirement for sold/changed properties.
const CACHE_TTL_SECONDS = 8;
const CACHE_KEY_PREFIX = "properties:available";

let connectPromise: Promise<unknown> | null = null;

async function ensureRedisConnected(): Promise<void> {
  if (redis.isOpen) return;
  if (connectPromise) return connectPromise as Promise<void>;

  connectPromise = redis.connect().finally(() => {
    connectPromise = null;
  });

  return connectPromise as Promise<void>;
}

export function buildAvailablePropertiesCacheKey(limit = 40): string {
  return `${CACHE_KEY_PREFIX}:${limit}`;
}

type CachedProperty = Omit<Property, "created_at" | "updated_at"> & {
  created_at: string;
  updated_at: string;
};

function restoreDates(properties: CachedProperty[]): Property[] {
  return properties.map((p) => ({
    ...p,
    created_at: new Date(p.created_at),
    updated_at: new Date(p.updated_at),
  }));
}

export async function getCachedAvailableProperties(limit = 40): Promise<Property[]> {
  const key = buildAvailablePropertiesCacheKey(limit);

  try {
    await ensureRedisConnected();
    const cached = await redis.get(key);

    if (cached !== null) {
      try {
        const parsed = JSON.parse(cached) as CachedProperty[];
        if (Array.isArray(parsed)) {
          return restoreDates(parsed);
        }
      } catch {
        // Malformed cached JSON: fall through to PostgreSQL.
      }
    }
  } catch {
    // Redis unavailable/connect/cache failure: fall through to PostgreSQL.
  }

  // Cache miss or Redis failure: query PostgreSQL (errors propagate, never cached).
  const properties = await getAvailableProperties(limit);

  try {
    await ensureRedisConnected();
    await redis.set(key, JSON.stringify(properties), { EX: CACHE_TTL_SECONDS });
  } catch {
    // Cache write failure must not prevent returning the database result.
  }

  return properties;
}
