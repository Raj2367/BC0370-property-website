import { pool } from "../src/lib/db";

async function main() {
  try {
    const result = await pool.query("SELECT NOW() AS database_time, current_database() AS database_name");

    console.log("PostgreSQL connection successful");
    console.log(`Database time: ${result.rows[0].database_time}`);
    console.log(`Database name: ${result.rows[0].database_name}`);
  } catch (err) {
    console.error("PostgreSQL connection failed:", err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
