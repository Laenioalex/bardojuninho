import type { PoolOptions } from "mysql2";

/**
 * Configuração do banco. Aceita:
 *  - DATABASE_URL=mysql://usuario:senha@host:3306/banco   (uso local)
 *  - ou os campos separados, como aparecem no hPanel da Hostinger:
 *    DB_HOST, DB_NAME, DB_USER, DB_PASSWORD (e DB_PORT, opcional)
 * Campos separados evitam ter que "codificar" senhas com @, # etc. numa URL.
 */
export function configBanco(): PoolOptions {
  const base: PoolOptions = { timezone: "Z", dateStrings: true };
  const { DATABASE_URL, DB_HOST, DB_NAME, DB_USER, DB_PASSWORD, DB_PORT } = process.env;
  if (DB_HOST && DB_NAME && DB_USER) {
    return { ...base, host: DB_HOST, database: DB_NAME, user: DB_USER, password: DB_PASSWORD ?? "", port: Number(DB_PORT) || 3306 };
  }
  if (DATABASE_URL) return { ...base, uri: DATABASE_URL };
  throw new Error("Banco não configurado: defina DB_HOST, DB_NAME, DB_USER e DB_PASSWORD (ou DATABASE_URL).");
}
