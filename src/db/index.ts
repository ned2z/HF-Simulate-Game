import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const isLocalDatabase =
  databaseUrl.includes("127.0.0.1") || databaseUrl.includes("localhost");

const needsSsl =
  !isLocalDatabase &&
  (databaseUrl.includes("sslmode=require") ||
    process.env.DATABASE_SSL === "true" ||
    process.env.VERCEL === "1");

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    max: process.env.VERCEL === "1" ? 5 : 15,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 10000,
    ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

// Reuse pool across hot-reloads in dev AND warm invocations in serverless production
globalForDb.__arenaNextJsPostgresqlPool = pool;

export const db = drizzle(pool);
