import { redis } from "../redis";
import {
  buildAvailablePropertiesCacheKey,
  getCachedAvailableProperties,
  updateProperty as updatePropertyService,
  updatePropertyStatus,
} from "../property-service";
import {
  getAvailableProperties,
  getPropertyById,
  updateProperty as repoUpdateProperty,
  Property,
  PropertyUpdate,
} from "../property-repository";

import "@testing-library/jest-dom";

jest.mock("../redis");
jest.mock("../property-repository");

const mockRedis = redis as unknown as {
  isOpen: boolean;
  connect: jest.Mock;
  quit: jest.Mock;
  get: jest.Mock;
  set: jest.Mock;
  del: jest.Mock;
  scan: jest.Mock;
  exists: jest.Mock;
  ttl: jest.Mock;
};
const mockGetAvailableProperties =
  getAvailableProperties as jest.MockedFunction<typeof getAvailableProperties>;
const mockGetPropertyById =
  getPropertyById as jest.MockedFunction<typeof getPropertyById>;
const mockUpdateProperty =
  repoUpdateProperty as jest.MockedFunction<typeof repoUpdateProperty>;

// In-memory Redis cache store simulating observable cache state.
const cacheStore = new Map<string, string>();

// In-memory property store simulating the database.
const properties: Property[] = [
  {
    id: "prop-1",
    title: "Available Property",
    description: "A nice flat in Mumbai",
    city: "Mumbai",
    price: "1500000",
    bedrooms: 2,
    status: "available",
    image_url: null,
    created_at: new Date("2026-01-01"),
    updated_at: new Date("2026-01-01"),
  },
  {
    id: "prop-2",
    title: "Another Available Property",
    description: "A flat in Delhi",
    city: "Delhi",
    price: "2000000",
    bedrooms: 3,
    status: "available",
    image_url: null,
    created_at: new Date("2026-01-02"),
    updated_at: new Date("2026-01-02"),
  },
];

function resetStore() {
  cacheStore.clear();
  properties[0].status = "available";
  properties[0].title = "Available Property";
  properties[0].price = "1500000";
  properties[1].status = "available";
  properties[1].title = "Another Available Property";
  properties[1].price = "2000000";
}

beforeEach(() => {
  resetStore();
  jest.clearAllMocks();

  mockRedis.isOpen = true;
  mockRedis.connect.mockResolvedValue(undefined);
  mockRedis.quit.mockResolvedValue(undefined);
  mockRedis.ttl.mockResolvedValue(8);

  mockRedis.get.mockImplementation(async (key: string) => {
    return cacheStore.get(key) ?? null;
  });

  mockRedis.set.mockImplementation(async (_key: string, value: string) => {
    cacheStore.set(_key, value);
    return "OK";
  });

  mockRedis.del.mockImplementation(async (keys: unknown) => {
    const keyList = Array.isArray(keys) ? keys : [keys];
    let count = 0;
    for (const key of keyList) {
      if (cacheStore.delete(String(key))) count += 1;
    }
    return count;
  });

  mockRedis.scan.mockImplementation(
    async (_cursor: unknown, { MATCH }: { MATCH: string }) => {
      const pattern = MATCH.replace(/\*/g, ".*");
      const regex = new RegExp(`^${pattern}$`);
      const keys = [...cacheStore.keys()].filter((k) => regex.test(k));
      return { cursor: "0", keys };
    }
  );

  mockRedis.exists.mockImplementation(async (key: unknown) => {
    return cacheStore.has(String(key)) ? 1 : 0;
  });

  mockGetPropertyById.mockImplementation(async (id: string) => {
    return properties.find((p) => p.id === id) ?? null;
  });

  mockGetAvailableProperties.mockImplementation(async (limit = 40) => {
    return properties
      .filter((p) => p.status === "available")
      .slice(0, limit);
  });

  mockUpdateProperty.mockImplementation(
    async (id: string, updates: PropertyUpdate) => {
      const idx = properties.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const updated = {
        ...properties[idx],
        ...updates,
        ...(updates.price !== undefined && { price: String(updates.price) }),
      } as Property;
      properties[idx] = updated;
      return updated;
    }
  );
});

describe("property service — cache invalidation on property update", () => {
  test("available property is cached, sold status invalidates cache, sold property absent on refetch", async () => {
    // 1. Property has status "available" (already set in resetStore)
    // 2. Fetch available properties
    const fetched1 = await getCachedAvailableProperties(40);

    // 3. Verify the property is returned
    expect(fetched1.some((p) => p.id === "prop-1")).toBe(true);
    expect(fetched1.length).toBe(2);

    // 4. Verify the result is cached in Redis
    const key40 = buildAvailablePropertiesCacheKey(40);
    const cachedBefore = await mockRedis.get(key40);
    expect(cachedBefore).not.toBeNull();

    // 5. Change the property's status to "sold"
    const updated = await updatePropertyService("prop-1", { status: "sold" });
    expect(updated).not.toBeNull();
    expect(updated!.status).toBe("sold");

    // 6. Verify cache invalidation occurred: Redis get returns null (cache cleared)
    const cachedAfter = await mockRedis.get(key40);
    expect(cachedAfter).toBeNull();

    // 7. Fetch available properties again
    const fetched2 = await getCachedAvailableProperties(40);

    // 8. Verify the sold property is absent
    expect(fetched2.some((p) => p.id === "prop-1")).toBe(false);
    expect(fetched2.length).toBe(1);
    expect(fetched2[0]!.id).toBe("prop-2");

    // 9. Verify the repository is queried again after invalidation
    expect(mockGetAvailableProperties).toHaveBeenCalledTimes(2);
  });

  test("changing the price invalidates the listing cache", async () => {
    const fetched1 = await getCachedAvailableProperties(40);
    expect(fetched1.find((p) => p.id === "prop-1")!.price).toBe("1500000");

    const key40 = buildAvailablePropertiesCacheKey(40);
    const cachedBefore = await mockRedis.get(key40);
    expect(cachedBefore).not.toBeNull();

    const updated = await updatePropertyService("prop-1", { price: 1800000 });
    expect(updated!.price).toBe("1800000");

    const cachedAfter = await mockRedis.get(key40);
    expect(cachedAfter).toBeNull();

    const fetched2 = await getCachedAvailableProperties(40);
    expect(fetched2.find((p) => p.id === "prop-1")!.price).toBe("1800000");
    expect(mockGetAvailableProperties).toHaveBeenCalledTimes(2);
  });

  test("changing the title invalidates the listing cache", async () => {
    const fetched1 = await getCachedAvailableProperties(40);
    expect(fetched1.find((p) => p.id === "prop-1")!.title).toBe("Available Property");

    const key40 = buildAvailablePropertiesCacheKey(40);
    await mockRedis.get(key40); // populate cache

    const updated = await updatePropertyService("prop-1", {
      title: "Renovated Flat",
    });
    expect(updated!.title).toBe("Renovated Flat");

    const cachedAfter = await mockRedis.get(key40);
    expect(cachedAfter).toBeNull();

    const fetched2 = await getCachedAvailableProperties(40);
    expect(fetched2.find((p) => p.id === "prop-1")!.title).toBe("Renovated Flat");
  });

  test("changing status from sold to available invalidates the listing cache", async () => {
    // Start with prop-1 as sold
    properties[0].status = "sold";

    const fetched1 = await getCachedAvailableProperties(40);
    expect(fetched1.some((p) => p.id === "prop-1")).toBe(false);
    expect(fetched1.length).toBe(1);

    const key40 = buildAvailablePropertiesCacheKey(40);
    const cachedBefore = await mockRedis.get(key40);
    expect(cachedBefore).not.toBeNull();

    const updated = await updatePropertyService("prop-1", {
      status: "available",
    });
    expect(updated!.status).toBe("available");

    const cachedAfter = await mockRedis.get(key40);
    expect(cachedAfter).toBeNull();

    const fetched2 = await getCachedAvailableProperties(40);
    expect(fetched2.some((p) => p.id === "prop-1")).toBe(true);
    expect(fetched2.length).toBe(2);
  });

  test("updating a nonexistent property does not invalidate the cache", async () => {
    const fetched1 = await getCachedAvailableProperties(40);
    expect(fetched1.length).toBe(2);

    const key40 = buildAvailablePropertiesCacheKey(40);
    const cachedBefore = await mockRedis.get(key40);
    expect(cachedBefore).not.toBeNull();

    const result = await updatePropertyService("nonexistent", {
      title: "New Title",
    });
    expect(result).toBeNull();

    const cachedAfter = await mockRedis.get(key40);
    expect(cachedAfter).not.toBeNull();
  });

  test("supplying unchanged values does not invalidate the cache", async () => {
    const fetched1 = await getCachedAvailableProperties(40);
    expect(fetched1.length).toBe(2);

    const key40 = buildAvailablePropertiesCacheKey(40);
    const cachedBefore = await mockRedis.get(key40);
    expect(cachedBefore).not.toBeNull();

    const updated = await updatePropertyService("prop-1", {
      title: "Available Property",
      status: "available",
    });
    expect(updated).not.toBeNull();
    expect(updated!.title).toBe("Available Property");

    const cachedAfter = await mockRedis.get(key40);
    expect(cachedAfter).not.toBeNull();
  });

  test("Redis invalidation failure does not undo a successful database update", async () => {
    const fetched1 = await getCachedAvailableProperties(40);
    expect(fetched1.length).toBe(2);

    const key40 = buildAvailablePropertiesCacheKey(40);
    await mockRedis.get(key40); // populate cache

    // Simulate Redis scan failure during invalidation
    mockRedis.scan.mockRejectedValueOnce(new Error("simulated redis scan failure"));

    const updated = await updatePropertyService("prop-1", { status: "sold" });
    expect(updated).not.toBeNull();
    expect(updated!.status).toBe("sold");

    // Verify the property was actually updated in the "database"
    const current = await mockGetPropertyById("prop-1");
    expect(current!.status).toBe("sold");
  });

  test("updatePropertyStatus delegates to updateProperty with same invalidation logic", async () => {
    const fetched1 = await getCachedAvailableProperties(40);
    expect(fetched1.some((p) => p.id === "prop-1")).toBe(true);

    const key40 = buildAvailablePropertiesCacheKey(40);
    await mockRedis.get(key40); // populate cache

    const updated = await updatePropertyStatus("prop-1", "sold");
    expect(updated!.status).toBe("sold");

    const cachedAfter = await mockRedis.get(key40);
    expect(cachedAfter).toBeNull();
  });

  test("cache hit avoids PostgreSQL query on subsequent fetch", async () => {
    const fetched1 = await getCachedAvailableProperties(40);
    expect(fetched1.length).toBe(2);
    expect(mockGetAvailableProperties).toHaveBeenCalledTimes(1);

    const key40 = buildAvailablePropertiesCacheKey(40);
    const cachedBefore = await mockRedis.get(key40);
    expect(cachedBefore).not.toBeNull();

    const fetched2 = await getCachedAvailableProperties(40);
    expect(fetched2.length).toBe(2);
    // Repository should NOT be queried again on cache hit
    expect(mockGetAvailableProperties).toHaveBeenCalledTimes(1);
  });
});
