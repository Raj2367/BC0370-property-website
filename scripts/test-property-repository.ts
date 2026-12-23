import { pool } from "../src/lib/db";
import { getAvailableProperties } from "../src/lib/property-repository";

async function main() {
  let queryCount = 0;
  const originalQuery = pool.query.bind(pool);
  (pool as unknown as { query: (...args: unknown[]) => unknown }).query = (...args: unknown[]) => {
    queryCount += 1;
    return originalQuery(...(args as Parameters<typeof originalQuery>));
  };

  try {
    const properties = await getAvailableProperties(40);

    console.log(`Available properties retrieved: ${properties.length}`);
    console.log(`SQL queries executed: ${queryCount}`);

    if (properties.length !== 40) {
      console.error(`Expected 40 properties, got ${properties.length}`);
      process.exitCode = 1;
    }
    if (queryCount !== 1) {
      console.error(`Expected 1 query, got ${queryCount}`);
      process.exitCode = 1;
    }
    if (properties[0]) {
      console.log(`Sample price (NUMERIC as string): ${properties[0].price}`);
      console.log(`Sample city: ${properties[0].city}`);
    }
  } finally {
    await pool.end();
  }
}

main();
