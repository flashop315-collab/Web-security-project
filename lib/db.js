import { neon } from "@neondatabase/serverless";

let cachedSql = null;

/**
 * Returns a Neon Postgres tagged-template query client.
 * Always use tagged templates (sql`SELECT ... WHERE id = ${id}`) so inputs
 * are safely parameterized and protected against SQL injection.
 */
export function getDb() {
  if (cachedSql) {
    return cachedSql;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }

  cachedSql = neon(databaseUrl);
  return cachedSql;
}
