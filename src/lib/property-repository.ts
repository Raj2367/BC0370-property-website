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
