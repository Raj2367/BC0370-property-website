import { redis } from "../src/lib/redis";

async function main() {
  try {
    await redis.connect();

    const pong = await redis.ping();

    console.log("Redis connection successful");
    console.log(`PING response: ${pong}`);
  } catch (err) {
    console.error("Redis connection failed:", err);
    process.exitCode = 1;
  } finally {
    if (redis.isOpen) {
      await redis.quit();
    }
  }
}

main();
