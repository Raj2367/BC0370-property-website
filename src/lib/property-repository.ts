import { pool } from "./db";

export type Property = {
  id: string;
  title: string;
  description: string | null;
  city: string;
  // pg returns NUMERIC as a string to preserve decimal precision
  price: string;
  bedrooms: number;
  status: "available" | "sold";
  image_url: string | null;
  created_at: Date;
  updated_at: Date;
};

export async function getAvailableProperties(limit = 40): Promise<Property[]> {
  const result = await pool.query<Property>(
    `SELECT id, title, description, city, price, bedrooms, status, image_url, created_at, updated_at
     FROM properties
     WHERE status = 'available'
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit]
  );

  return result.rows;
}

export async function getPropertyById(id: string): Promise<Property | null> {
  const result = await pool.query<Property>(
    `SELECT id, title, description, city, price, bedrooms, status, image_url, created_at, updated_at
     FROM properties
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
}

export type PropertyUpdate = {
  title?: string;
  description?: string | null;
  city?: string;
  price?: number;
  bedrooms?: number;
  status?: "available" | "sold";
  image_url?: string | null;
};

const ALLOWED_COLUMNS: ReadonlySet<string> = new Set([
  "title",
  "description",
  "city",
  "price",
  "bedrooms",
  "status",
  "image_url",
]);

function valuesEqual(current: unknown, next: unknown, key: string): boolean {
  if (key === "price") {
    return Number(current) === Number(next);
  }
  if (current === next) return true;
  if (current == null || next == null) return current == next;
  return String(current) === String(next);
}

export async function updateProperty(
  id: string,
  updates: PropertyUpdate
): Promise<Property | null> {
  const current = await getPropertyById(id);
  if (!current) return null;

  const changes: Array<{ column: string; value: unknown }> = [];

  for (const key of Object.keys(updates) as Array<keyof PropertyUpdate>) {
    if (updates[key] === undefined) continue;
    if (!ALLOWED_COLUMNS.has(key)) continue;

    const newValue = updates[key];
    const currentValue = (current as Record<string, unknown>)[key];

    if (valuesEqual(currentValue, newValue, key)) continue;

    changes.push({ column: key, value: newValue });
  }

  if (changes.length === 0) {
    return current;
  }

  const setClause = changes.map((_, i) => `${changes[i].column} = $${i + 2}`).join(", ");
  const values = changes.map((c) => c.value);

  const result = await pool.query<Property>(
    `UPDATE properties
     SET ${setClause}, updated_at = NOW()
     WHERE id = $1
     RETURNING id, title, description, city, price, bedrooms, status, image_url, created_at, updated_at`,
    [id, ...values]
  );

  return result.rows[0] ?? null;
}

export async function updatePropertyStatus(
  id: string,
  status: "available" | "sold"
): Promise<Property | null> {
  const result = await pool.query<Property>(
    `UPDATE properties
     SET status = $2, updated_at = NOW()
     WHERE id = $1
     RETURNING id, title, description, city, price, bedrooms, status, image_url, created_at, updated_at`,
    [id, status]
  );

  return result.rows[0] ?? null;
}
