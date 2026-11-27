/**
 * Aplica as migrações SQL de ./drizzle em ordem, registrando cada uma na tabela _migracoes.
 *
 *   npm run db:migrar                          aplica as pendentes
 *   npm run db:migrar -- --baseline=0000_inicial   marca como já aplicada (banco criado antes deste script)
 *
 * Segurança: recusa qualquer migração com TRUNCATE, DROP TABLE, DROP COLUMN ou DELETE
 * (o drizzle-kit push lê errado o esquema do MariaDB e tenta esvaziar tabelas).
 * Para algo destrutivo de propósito, revise o SQL e rode com --permitir-destrutivo.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import mysql from "mysql2/promise";

const PASTA = join(process.cwd(), "drizzle");
const args = process.argv.slice(2);
const baseline = args.find((a) => a.startsWith("--baseline="))?.split("=")[1];
const permitirDestrutivo = args.includes("--permitir-destrutivo");
const PERIGOSO = /\b(TRUNCATE|DROP\s+TABLE|DROP\s+COLUMN|DELETE\s+FROM)\b/i;

const conn = await mysql.createConnection({ uri: process.env.DATABASE_URL!, multipleStatements: false });
await conn.query(
  "CREATE TABLE IF NOT EXISTS _migracoes (nome VARCHAR(190) PRIMARY KEY, aplicada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)",
);
const [linhas] = (await conn.query("SELECT nome FROM _migracoes")) as unknown as [{ nome: string }[]];
const feitas = new Set(linhas.map((l) => l.nome));
const arquivos = readdirSync(PASTA).filter((f) => f.endsWith(".sql")).sort();

if (baseline) {
  for (const f of arquivos) {
    const nome = f.replace(/\.sql$/, "");
    if (!feitas.has(nome)) await conn.query("INSERT INTO _migracoes (nome) VALUES (?)", [nome]);
    console.log(`marcada como aplicada: ${nome}`);
    if (nome === baseline) break;
  }
  await conn.end();
  process.exit(0);
}

let aplicadas = 0;
for (const f of arquivos) {
  const nome = f.replace(/\.sql$/, "");
  if (feitas.has(nome)) continue;
  const sql = readFileSync(join(PASTA, f), "utf8");
  if (PERIGOSO.test(sql) && !permitirDestrutivo) {
    console.error(`✖ ${nome} contém comando destrutivo (TRUNCATE/DROP/DELETE). Revise o arquivo; nada foi aplicado.`);
    process.exit(1);
  }
  const comandos = sql.split("--> statement-breakpoint").map((s) => s.trim()).filter(Boolean);
  console.log(`→ ${nome} (${comandos.length} comandos)`);
  // MySQL não tem DDL transacional: se falhar no meio, o erro diz onde parou
  for (const [i, c] of comandos.entries()) {
    try {
      await conn.query(c);
    } catch (e) {
      console.error(`✖ falhou no comando ${i + 1} de ${nome}:\n${c}\n${(e as Error).message}`);
      process.exit(1);
    }
  }
  await conn.query("INSERT INTO _migracoes (nome) VALUES (?)", [nome]);
  aplicadas++;
}
await conn.end();
console.log(aplicadas ? `✔ ${aplicadas} migração(ões) aplicada(s).` : "✔ Banco já está atualizado.");
