"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { lerConfig } from "@/lib/config";
import { num, txt, type Estado } from "@/lib/form";
import { agoraLocal } from "@/lib/format";
import { nomeCompetencia, paraCentavos } from "@/lib/financeiro";
import { CATEGORIAS_ENTRADA, CATEGORIAS_SAIDA } from "@/lib/db/schema";

const { lancamentos, mensalidades, jogadores } = schema;

// Financeiro é só para administradores (editores lançam súmulas e cadastros)
const exigirTesouraria = () => exigirAdmin("admin");

function atualizar() {
  revalidatePath("/admin/financeiro", "layout");
  revalidatePath("/admin");
}

const COMPETENCIA = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

/* ---------------- Caixa ---------------- */

export async function salvarLancamento(_: Estado, fd: FormData): Promise<Estado> {
  const eu = await exigirTesouraria();
  const [tipo, categoria] = (txt(fd, "categoria", 60) ?? "").split("|") as ["entrada" | "saida", string];
  const valida = tipo === "entrada" ? (CATEGORIAS_ENTRADA as readonly string[]).includes(categoria) : tipo === "saida" && (CATEGORIAS_SAIDA as readonly string[]).includes(categoria);
  if (!valida) return { erro: "Escolha a categoria." };
  const valorCentavos = paraCentavos(txt(fd, "valor", 20));
  if (!valorCentavos || valorCentavos <= 0) return { erro: "Informe um valor válido, por exemplo 120,00." };
  if (valorCentavos > 100_000_000) return { erro: "Valor alto demais." };
  const data = txt(fd, "data", 10);
  if (!data || !DATA.test(data)) return { erro: "Informe a data." };

  await db.insert(lancamentos).values({
    data,
    tipo,
    categoria,
    descricao: txt(fd, "descricao", 200),
    valorCentavos,
    jogadorId: num(fd, "jogadorId"),
    partidaId: num(fd, "partidaId"),
    criadoPor: eu.id,
  });
  atualizar();
  return { ok: `${tipo === "entrada" ? "Entrada" : "Saída"} registrada.` };
}

/** Excluir um lançamento de mensalidade desfaz o pagamento da mensalidade. */
export async function excluirLancamento(id: number) {
  await exigirTesouraria();
  await db.transaction(async (tx) => {
    await tx.update(mensalidades).set({ pagoEm: null, lancamentoId: null }).where(eq(mensalidades.lancamentoId, id));
    await tx.delete(lancamentos).where(eq(lancamentos.id, id));
  });
  atualizar();
}

/* ---------------- Mensalidades ---------------- */

/** Cria a mensalidade do mês para todos os atletas ativos que ainda não têm. */
export async function gerarMensalidades(competencia: string) {
  await exigirTesouraria();
  if (!COMPETENCIA.test(competencia)) return;
  const cfg = await lerConfig();
  const valor = paraCentavos(cfg.valor_mensalidade) ?? 0;
  const ativos = await db.select({ id: jogadores.id }).from(jogadores).where(eq(jogadores.ativo, true));
  if (!ativos.length) return;
  const existentes = await db
    .select({ jogadorId: mensalidades.jogadorId })
    .from(mensalidades)
    .where(eq(mensalidades.competencia, competencia));
  const ja = new Set(existentes.map((e) => e.jogadorId));
  const novos = ativos.filter((a) => !ja.has(a.id));
  if (novos.length) await db.insert(mensalidades).values(novos.map((a) => ({ jogadorId: a.id, competencia, valorCentavos: valor, isento: valor === 0 })));
  atualizar();
}

/** Registra o pagamento: cria a entrada no caixa e liga à mensalidade. */
export async function pagarMensalidade(id: number) {
  const eu = await exigirTesouraria();
  const hoje = agoraLocal().slice(0, 10);
  await db.transaction(async (tx) => {
    const [m] = await tx.select().from(mensalidades).where(and(eq(mensalidades.id, id), isNull(mensalidades.pagoEm))).limit(1);
    if (!m || m.isento) return; // já paga (clique duplo) ou isenta
    const [{ id: lancamentoId }] = await tx
      .insert(lancamentos)
      .values({
        data: hoje,
        tipo: "entrada",
        categoria: "Mensalidade",
        descricao: `Mensalidade ${nomeCompetencia(m.competencia)}`,
        valorCentavos: m.valorCentavos,
        jogadorId: m.jogadorId,
        criadoPor: eu.id,
      })
      .$returningId();
    await tx.update(mensalidades).set({ pagoEm: hoje, lancamentoId }).where(eq(mensalidades.id, id));
  });
  atualizar();
}

export async function desfazerPagamento(id: number) {
  await exigirTesouraria();
  await db.transaction(async (tx) => {
    const [m] = await tx.select().from(mensalidades).where(eq(mensalidades.id, id)).limit(1);
    if (!m?.pagoEm) return;
    await tx.update(mensalidades).set({ pagoEm: null, lancamentoId: null }).where(eq(mensalidades.id, id));
    if (m.lancamentoId) await tx.delete(lancamentos).where(eq(lancamentos.id, m.lancamentoId));
  });
  atualizar();
}

export async function alternarIsencao(id: number) {
  await exigirTesouraria();
  const [m] = await db.select().from(mensalidades).where(eq(mensalidades.id, id)).limit(1);
  if (!m || m.pagoEm) return; // paga não pode virar isenta: desfaça o pagamento antes
  await db.update(mensalidades).set({ isento: !m.isento }).where(eq(mensalidades.id, id));
  atualizar();
}

export async function alterarValorMensalidade(id: number, _: Estado, fd: FormData): Promise<Estado> {
  await exigirTesouraria();
  const valor = paraCentavos(txt(fd, "valor", 20));
  if (valor == null) return { erro: "Valor inválido." };
  const [m] = await db.select().from(mensalidades).where(eq(mensalidades.id, id)).limit(1);
  if (!m) return { erro: "Mensalidade não encontrada." };
  if (m.pagoEm) return { erro: "Já está paga. Desfaça o pagamento para mudar o valor." };
  await db.update(mensalidades).set({ valorCentavos: valor }).where(eq(mensalidades.id, id));
  atualizar();
  return { ok: "Valor atualizado." };
}

/** Remove mensalidades não pagas (ex.: jogador saiu do time antes do mês). */
export async function excluirMensalidades(ids: number[]) {
  await exigirTesouraria();
  const lista = ids.filter((x) => Number.isInteger(x) && x > 0);
  if (!lista.length) return;
  await db.delete(mensalidades).where(and(inArray(mensalidades.id, lista), isNull(mensalidades.pagoEm)));
  atualizar();
}
