/**
 * Aplica as migrações pendentes no banco do .env (o site também faz isso sozinho ao iniciar).
 * Uso: npm run db:migrar
 * Recusa migração com TRUNCATE/DROP/DELETE; para algo destrutivo de propósito, revise e use --permitir-destrutivo.
 */
import mysql from "mysql2/promise";
import { configBanco } from "../src/lib/conexao";
import { aplicarMigracoes } from "../src/lib/inicializacao";

const conn = await mysql.createConnection(configBanco());
try {
  await aplicarMigracoes(conn, (m) => console.log(`✔ ${m}`), process.argv.includes("--permitir-destrutivo"));
} catch (e) {
  console.error(`✖ ${(e as Error).message}`);
  process.exitCode = 1;
} finally {
  await conn.end();
}
