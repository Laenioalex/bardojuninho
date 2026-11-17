import "server-only";

import { Pool, type PoolClient } from "pg";

let pool: Pool | undefined;

export function database() {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || !["127.0.0.1", "localhost"].includes(new URL(connectionString).hostname)) {
    throw new Error("Configure um PostgreSQL local em DATABASE_URL.");
  }
  pool = new Pool({ connectionString, connectionTimeoutMillis: 5000, statement_timeout: 5000 });
  return pool;
}

export async function transaction<T>(operation: (client: PoolClient) => Promise<T>) {
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
