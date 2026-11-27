import "server-only";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";
import { configBanco } from "@/lib/conexao";

const globalForDb = globalThis as unknown as { pool?: mysql.Pool };

function criarPool() {
  try {
    return mysql.createPool({ ...configBanco(), connectionLimit: 5 });
  } catch (e) {
    // durante o build o banco pode não estar configurado: só falha quando alguém usar
    console.warn(`[banco] ${(e as Error).message}`);
    return mysql.createPool({ host: "127.0.0.1", database: "banco_nao_configurado" });
  }
}

const pool = globalForDb.pool ?? criarPool();

if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle(pool, { schema, mode: "default" });
export { schema };
