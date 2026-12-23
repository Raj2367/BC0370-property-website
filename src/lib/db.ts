import { Pool } from "pg";

const pool = new Pool({
  host: process.env.PGHOST ?? "localhost",
  port: Number(process.env.PGPORT ?? 5432),
  user: process.env.PGUSER ?? "property_user",
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE ?? "property_website",
});

pool.on("error", (err) => {
  console.error("Unexpected idle client error:", err);
});

export { pool };
