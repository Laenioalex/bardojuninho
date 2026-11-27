import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { agoraLocal } from "@/lib/format";
import { JANELA_MIN, decidirBloqueio, ipDoCliente } from "@/lib/seguranca";
import { urlDoSite } from "@/lib/site";

const COOKIE = "bdj_sessao";
const DURACAO_DIAS = 14;

let segredoCache: Uint8Array | null = null;

/** Segredo que assina as sessões: SESSION_SECRET, ou o gerado automaticamente e guardado no banco. */
async function chave() {
  if (segredoCache) return segredoCache;
  let s = process.env.SESSION_SECRET ?? "";
  if (s.length < 32) {
    const [linha] = await db.select().from(schema.configuracoes).where(eq(schema.configuracoes.chave, "segredo_sessao")).limit(1);
    s = linha?.valor ?? "";
  }
  if (s.length < 32) throw new Error("Segredo de sessão ausente (o banco foi preparado na inicialização?).");
  segredoCache = new TextEncoder().encode(s);
  return segredoCache;
}

// hash de verdade, usado quando o e-mail não existe: o tempo de resposta fica igual
let hashFalso: string | null = null;
const obterHashFalso = () => (hashFalso ??= bcrypt.hashSync(crypto.randomUUID(), 10));

export type Papel = "admin" | "editor" | "bar";
export type Sessao = { id: number; nome: string; papel: Papel };
export type ResultadoLogin = { ok: true } | { ok: false; motivo: "credenciais" | "bloqueado" };

async function origem() {
  const h = await headers();
  return { ip: ipDoCliente(h.get("x-forwarded-for"), h.get("x-real-ip")), userAgent: (h.get("user-agent") ?? "").slice(0, 200) };
}

async function gravarCookie(admin: { id: number; nome: string; papel: string; sessaoVersao: number }) {
  const token = await new SignJWT({ nome: admin.nome, papel: admin.papel, v: admin.sessaoVersao })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(admin.id))
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_DIAS}d`)
    .sign(await chave());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // em produção o site roda em https; localmente (http) o cookie seguro seria descartado
    secure: urlDoSite().startsWith("https://"),
    path: "/",
    maxAge: DURACAO_DIAS * 86400,
  });
}

export async function entrar(emailBruto: string, senha: string): Promise<ResultadoLogin> {
  const email = emailBruto.trim().toLowerCase().slice(0, 190);
  const { ip, userAgent } = await origem();
  const desde = agoraLocal(-JANELA_MIN);

  // 1) muitas falhas recentes? recusa sem nem conferir a senha
  const [falhas] = await db
    .select({
      email: sql<number>`SUM(${schema.acessosAdmin.email} = ${email})`,
      ip: sql<number>`SUM(${schema.acessosAdmin.ip} = ${ip})`,
    })
    .from(schema.acessosAdmin)
    .where(and(eq(schema.acessosAdmin.sucesso, false), gte(schema.acessosAdmin.criadoEm, desde)));
  const registrar = (sucesso: boolean, adminId: number | null = null) =>
    db.insert(schema.acessosAdmin).values({ email, adminId, ip, userAgent, sucesso, criadoEm: agoraLocal() });

  if (decidirBloqueio({ email: Number(falhas?.email ?? 0), ip: Number(falhas?.ip ?? 0) })) {
    await registrar(false);
    return { ok: false, motivo: "bloqueado" };
  }

  // 2) confere a senha (sempre roda o bcrypt, exista ou não o e-mail)
  const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.email, email)).limit(1);
  const ok = await bcrypt.compare(senha, admin?.senhaHash ?? obterHashFalso());
  if (!admin || !admin.ativo || !ok) {
    await registrar(false, admin?.id ?? null);
    return { ok: false, motivo: "credenciais" };
  }

  await registrar(true, admin.id);
  await gravarCookie(admin);
  return { ok: true };
}

export async function sair() {
  (await cookies()).delete(COOKIE);
}

export async function sessaoAtual(): Promise<Sessao | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await chave(), { algorithms: ["HS256"] });
    const id = Number(payload.sub);
    // confere no banco: admin desativado ou sessão revogada perde o acesso na hora
    const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.id, id)).limit(1);
    if (!admin || !admin.ativo || payload.v !== admin.sessaoVersao) return null;
    return { id, nome: admin.nome, papel: admin.papel };
  } catch {
    return null;
  }
}

/**
 * Use em toda página e ação do /admin.
 * - sem argumento: qualquer pessoa logada
 * - "editor": área do time · "bar": área do bar · "admin": só o admin geral
 * O admin geral sempre passa.
 */
export async function exigirAdmin(papel?: Papel): Promise<Sessao> {
  const s = await sessaoAtual();
  if (!s) redirect("/admin/entrar");
  if (papel && s.papel !== "admin" && s.papel !== papel) redirect("/admin");
  return s;
}

/** Derruba todas as sessões de um admin (troca de senha, "sair de todos", desativação). */
export async function revogarSessoes(adminId: number) {
  await db.update(schema.admins).set({ sessaoVersao: sql`${schema.admins.sessaoVersao} + 1` }).where(eq(schema.admins.id, adminId));
}

/** Depois de revogar as próprias sessões, mantém só este navegador conectado. */
export async function renovarMinhaSessao(adminId: number) {
  const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.id, adminId)).limit(1);
  if (admin) await gravarCookie(admin);
}

export function hashSenha(senha: string) {
  return bcrypt.hash(senha, 12);
}
