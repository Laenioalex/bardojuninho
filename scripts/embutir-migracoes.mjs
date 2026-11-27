/**
 * Copia as migrações SQL de ./drizzle para src/lib/migracoes-geradas.ts,
 * para que o próprio site consiga criar/atualizar as tabelas ao iniciar.
 * Roda sozinho antes de "npm run build" (prebuild). JavaScript puro: não depende de dev-dependencies.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const pasta = join(process.cwd(), "drizzle");
const migracoes = readdirSync(pasta)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => ({ nome: f.replace(/\.sql$/, ""), sql: readFileSync(join(pasta, f), "utf8").replace(/\r\n/g, "\n") }));

const saida = `// ARQUIVO GERADO por scripts/embutir-migracoes.mjs — não edite à mão.
// Para mudar o banco: altere src/lib/db/schema.ts, rode "npm run db:generate" e depois "npm run db:migrar".
export const MIGRACOES: { nome: string; sql: string }[] = ${JSON.stringify(migracoes, null, 2)};
`;
writeFileSync(join(process.cwd(), "src/lib/migracoes-geradas.ts"), saida);
console.log(`${migracoes.length} migrações embutidas: ${migracoes.map((m) => m.nome).join(", ")}`);
