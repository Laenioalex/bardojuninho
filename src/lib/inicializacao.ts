/**
 * Preparação automática do banco ao iniciar o site (e pelos scripts de terminal).
 * Tudo aqui é idempotente: rodar de novo não muda nada que já esteja pronto.
 */
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Connection, RowDataPacket } from "mysql2/promise";
import { MIGRACOES } from "./migracoes-geradas";
import { validarSenha } from "./seguranca";

type Log = (msg: string) => void;
const PERIGOSO = /\b(TRUNCATE|DROP\s+TABLE|DROP\s+COLUMN|DELETE\s+FROM)\b/i;

async function linhas<T>(conn: Connection, sql: string, params: unknown[] = []) {
  const [r] = await conn.query<(T & RowDataPacket)[]>(sql, params);
  return r;
}

/** 1) Cria/atualiza as tabelas. Recusa migração destrutiva (a não ser que permitido de propósito). */
export async function aplicarMigracoes(conn: Connection, log: Log, permitirDestrutivo = false) {
  await conn.query("CREATE TABLE IF NOT EXISTS _migracoes (nome VARCHAR(190) PRIMARY KEY, aplicada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)");
  const feitas = new Set((await linhas<{ nome: string }>(conn, "SELECT nome FROM _migracoes")).map((l) => l.nome));
  let n = 0;
  for (const m of MIGRACOES) {
    if (feitas.has(m.nome)) continue;
    if (PERIGOSO.test(m.sql) && !permitirDestrutivo)
      throw new Error(`Migração ${m.nome} contém comando destrutivo (TRUNCATE/DROP/DELETE). Nada foi aplicado.`);
    for (const comando of m.sql.split("--> statement-breakpoint").map((s) => s.trim()).filter(Boolean)) await conn.query(comando);
    await conn.query("INSERT INTO _migracoes (nome) VALUES (?)", [m.nome]);
    log(`tabelas: migração ${m.nome} aplicada`);
    n++;
  }
  if (!n) log("tabelas: já estão atualizadas");
}

/** 2) Segredo das sessões: usa SESSION_SECRET se houver; senão gera um e guarda no banco. */
export async function garantirSegredoSessao(conn: Connection, log: Log) {
  if ((process.env.SESSION_SECRET ?? "").length >= 32) return;
  const [r] = await conn.query<import("mysql2").ResultSetHeader>(
    "INSERT IGNORE INTO configuracoes (chave, valor) VALUES ('segredo_sessao', ?)",
    [randomBytes(32).toString("hex")],
  );
  if (r.affectedRows) log("sessões: segredo gerado e guardado no banco");
}

const CATEGORIAS: [string, string | null][] = [
  ["Espetipão", null],
  ["Espetinho", null],
  ["Porções", "Para dividir com a turma"],
  ["Janta", null],
  ["Hambúrguer", null],
  ["Bebidas", "Cerveja gelada, refrigerante e mais"],
];

/** 3) Categorias do cardápio: só na primeira vez (se o admin apagar depois, não voltam). */
export async function criarCardapioInicial(conn: Connection, log: Log) {
  const [flag] = await linhas<{ n: number }>(conn, "SELECT COUNT(*) n FROM configuracoes WHERE chave = 'cardapio_inicial_feito'");
  if (Number(flag.n) > 0) return;
  const [cats] = await linhas<{ n: number }>(conn, "SELECT COUNT(*) n FROM cardapio_categorias");
  if (Number(cats.n) === 0) {
    for (const [i, [nome, descricao]] of CATEGORIAS.entries())
      await conn.query("INSERT INTO cardapio_categorias (nome, descricao, ordem) VALUES (?,?,?)", [nome, descricao, i + 1]);
    log(`cardápio: ${CATEGORIAS.length} categorias criadas`);
  }
  await conn.query("INSERT IGNORE INTO configuracoes (chave, valor) VALUES ('cardapio_inicial_feito', '1')");
}

/** 4) Primeiro administrador, a partir de ADMIN_EMAIL e ADMIN_SENHA (só se ainda não houver nenhum). */
export async function criarPrimeiroAdmin(conn: Connection, log: Log) {
  const [r] = await linhas<{ n: number }>(conn, "SELECT COUNT(*) n FROM admins");
  if (Number(r.n) > 0) return;
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const senha = process.env.ADMIN_SENHA ?? "";
  const nome = (process.env.ADMIN_NOME ?? "").trim() || "Administrador";
  if (!email || !senha) {
    log("acesso: nenhum administrador ainda. Defina ADMIN_EMAIL e ADMIN_SENHA e reinicie o site.");
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return log("acesso: ADMIN_EMAIL inválido. Corrija e reinicie.");
  const fraca = validarSenha(senha, { email, nome });
  if (fraca) return log(`acesso: ADMIN_SENHA recusada (${fraca}) Corrija e reinicie.`);
  await conn.query("INSERT INTO admins (nome, email, senha_hash, papel) VALUES (?, ?, ?, 'admin')", [nome, email, await bcrypt.hash(senha, 12)]);
  log(`acesso: administrador geral ${email} criado. Entre em /admin e, por segurança, apague ADMIN_SENHA da Hostinger.`);
}

/** Roda tudo, com trava no banco para dois processos não migrarem ao mesmo tempo. */
export async function prepararBanco(conn: Connection, log: Log) {
  const [trava] = await linhas<{ ok: number }>(conn, "SELECT GET_LOCK('bdj_inicializacao', 30) ok");
  if (Number(trava.ok) !== 1) throw new Error("Não consegui a trava de inicialização do banco.");
  try {
    await aplicarMigracoes(conn, log);
    await garantirSegredoSessao(conn, log);
    await criarCardapioInicial(conn, log);
    await criarPrimeiroAdmin(conn, log);
  } finally {
    await conn.query("SELECT RELEASE_LOCK('bdj_inicializacao')");
  }
}
