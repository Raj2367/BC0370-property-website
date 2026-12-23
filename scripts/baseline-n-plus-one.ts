import { Client } from "pg";

async function main() {
  if (!process.env.PGPASSWORD) {
    console.error("Error: PGPASSWORD environment variable is required");
    process.exit(1);
  }

  const client = new Client({
    host: process.env.PGHOST ?? "localhost",
    port: Number(process.env.PGPORT ?? 5432),
    user: process.env.PGUSER ?? "property_user",
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE ?? "property_website",
  });

  await client.connect();

  let queryCount = 0;
  const start = process.hrtime.bigint();

  try {
    // Query 1: fetch IDs of 40 available properties (N)
    const idsResult = await client.query(
      "SELECT id FROM properties WHERE status = 'available' ORDER BY created_at DESC LIMIT 40"
    );
    queryCount += 1;

    const ids = idsResult.rows.map((row) => row.id);

    // Queries 2..N+1: one separate SELECT per property ID (the N+1 problem)
    for (const id of ids) {
      await client.query("SELECT * FROM properties WHERE id = $1", [id]);
      queryCount += 1;
    }

    const end = process.hrtime.bigint();
    const durationMs = Number(end - start) / 1_000_000;

    console.log(`Available properties retrieved: ${ids.length}`);
    console.log(`SQL queries executed: ${queryCount}`);
    console.log(`Total execution time: ${durationMs.toFixed(2)} ms`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
