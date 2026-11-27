"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, notInArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import bcrypt from "bcryptjs";
import { entrar, exigirAdmin, hashSenha, renovarMinhaSessao, revogarSessoes, sair } from "@/lib/auth";
import { validarSenha } from "@/lib/seguranca";
import { bool, num, txt, umDe, urlSegura, type Estado } from "@/lib/form";
import { deInputDataHora } from "@/lib/format";
import { CONFIG_PADRAO, type ChaveConfig } from "@/lib/config";
import { POSICOES } from "@/lib/db/schema";
import { paraCentavos } from "@/lib/financeiro";

const { jogadores, adversarios, locais, competicoes, partidas, eventos, participacoes, imagens, configuracoes, admins } = schema;

function atualizarSite() {
  revalidatePath("/", "layout");
}

/* ---------------- Sessão ---------------- */

export async function acaoEntrar(_: Estado, fd: FormData): Promise<Estado> {
  const r = await entrar(txt(fd, "email") ?? "", String(fd.get("senha") ?? "").slice(0, 200));
  if (!r.ok)
    return {
      erro:
        r.motivo === "bloqueado"
          ? "Muitas tentativas erradas. Por segurança, o acesso foi bloqueado por 15 minutos."
          : "E-mail ou senha inválidos.",
    };
  redirect("/admin");
}

export async function acaoSair() {
  await sair();
  redirect("/admin/entrar");
}

/* ---------------- Imagens ---------------- */

const MAX_IMAGEM = 1_500_000;

/** Recebe um data URL (já redimensionado no navegador) e grava no banco. */
async function salvarImagem(fd: FormData, campo = "imagem"): Promise<number | null | undefined> {
  const v = fd.get(campo);
  if (v === "remover") return null;
  if (typeof v !== "string" || !v.startsWith("data:image/")) return undefined; // sem mudança
  const m = v.match(/^data:(image\/(?:webp|jpeg|png));base64,(.+)$/);
  if (!m) throw new Error("Formato de imagem não suportado.");
  const dados = Buffer.from(m[2], "base64");
  if (dados.length > MAX_IMAGEM) throw new Error("Imagem muito grande.");
  const [r] = await db.insert(imagens).values({ mime: m[1], dados }).$returningId();
  return r.id;
}

/* ---------------- Jogadores ---------------- */

export async function salvarJogador(_: Estado, fd: FormData): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  const id = num(fd, "id");
  const nome = txt(fd, "nome", 120);
  if (!nome) return { erro: "Informe o nome." };
  const numero = num(fd, "numero");
  if (numero != null && (numero < 0 || numero > 999)) return { erro: "Número de camisa inválido." };

  let fotoId: number | null | undefined;
  try {
    fotoId = await salvarImagem(fd);
  } catch (e) {
    return { erro: (e as Error).message };
  }

  const dados = {
    nome,
    apelido: txt(fd, "apelido", 60),
    numero,
    posicao: umDe(fd, "posicao", POSICOES),
    nascimento: txt(fd, "nascimento", 10),
    whatsapp: txt(fd, "whatsapp", 20),
    desde: txt(fd, "desde", 10),
    ativo: bool(fd, "ativo"),
    obs: txt(fd, "obs", 2000),
    ...(fotoId !== undefined ? { fotoId } : {}),
  };
  if (id) await db.update(jogadores).set(dados).where(eq(jogadores.id, id));
  else await db.insert(jogadores).values(dados);
  atualizarSite();
  redirect("/admin/jogadores");
}

export async function excluirJogador(id: number): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  const [uso] = await db
    .select({ n: sql<number>`count(*)` })
    .from(eventos)
    .where(or(eq(eventos.jogadorId, id), eq(eventos.assistenteId, id)));
  const [jogos] = await db.select({ n: sql<number>`count(*)` }).from(participacoes).where(and(eq(participacoes.jogadorId, id), eq(participacoes.jogou, true)));
  if (Number(uso.n) + Number(jogos.n) > 0)
    return { erro: "Este jogador tem histórico em súmulas. Marque como inativo em vez de excluir, para não apagar estatísticas." };
  await db.delete(jogadores).where(eq(jogadores.id, id));
  atualizarSite();
  redirect("/admin/jogadores");
}

/* ---------------- Adversários ---------------- */

export async function salvarAdversario(_: Estado, fd: FormData): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  const id = num(fd, "id");
  const nome = txt(fd, "nome", 120);
  if (!nome) return { erro: "Informe o nome do time." };
  let escudoId: number | null | undefined;
  try {
    escudoId = await salvarImagem(fd);
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const dados = {
    nome,
    bairro: txt(fd, "bairro", 80),
    cidade: txt(fd, "cidade", 80),
    contatoNome: txt(fd, "contatoNome", 120),
    contatoWhatsapp: txt(fd, "contatoWhatsapp", 20),
    localId: num(fd, "localId"),
    obs: txt(fd, "obs", 2000),
    ...(escudoId !== undefined ? { escudoId } : {}),
  };
  let novoId = id;
  if (id) await db.update(adversarios).set(dados).where(eq(adversarios.id, id));
  else [{ id: novoId }] = await db.insert(adversarios).values(dados).$returningId();
  atualizarSite();
  const voltar = txt(fd, "voltar", 200);
  redirect(voltar && voltar.startsWith("/admin/") ? `${voltar}${voltar.includes("?") ? "&" : "?"}adversario=${novoId}` : "/admin/adversarios");
}

export async function excluirAdversario(id: number): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  const [uso] = await db.select({ n: sql<number>`count(*)` }).from(partidas).where(eq(partidas.adversarioId, id));
  if (Number(uso.n) > 0) return { erro: "Há partidas contra este time. Exclua as partidas primeiro." };
  await db.delete(adversarios).where(eq(adversarios.id, id));
  atualizarSite();
  redirect("/admin/adversarios");
}

/* ---------------- Locais ---------------- */

export async function salvarLocal(_: Estado, fd: FormData): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  const id = num(fd, "id");
  const nome = txt(fd, "nome", 120);
  if (!nome) return { erro: "Informe o nome do local." };
  const maps = txt(fd, "mapsUrl", 500);
  if (maps && !urlSegura(maps)) return { erro: "Link do mapa inválido (precisa começar com https://)." };
  const dados = {
    nome,
    endereco: txt(fd, "endereco", 255),
    bairro: txt(fd, "bairro", 80),
    cidade: txt(fd, "cidade", 80),
    mapsUrl: urlSegura(maps),
    tipoCampo: txt(fd, "tipoCampo", 40),
    obs: txt(fd, "obs", 2000),
  };
  if (id) await db.update(locais).set(dados).where(eq(locais.id, id));
  else await db.insert(locais).values(dados);
  atualizarSite();
  redirect("/admin/locais");
}

export async function excluirLocal(id: number): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  await db.delete(locais).where(eq(locais.id, id)); // partidas ficam com local vazio
  atualizarSite();
  redirect("/admin/locais");
}

/* ---------------- Competições ---------------- */

export async function salvarCompeticao(_: Estado, fd: FormData): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  const nome = txt(fd, "nome", 120);
  if (!nome) return { erro: "Informe o nome." };
  const tipo = umDe(fd, "tipo", ["amistoso", "campeonato", "copa", "festival"] as const) ?? "amistoso";
  const id = num(fd, "id");
  if (id) await db.update(competicoes).set({ nome, tipo }).where(eq(competicoes.id, id));
  else await db.insert(competicoes).values({ nome, tipo });
  atualizarSite();
  return { ok: "Salvo." };
}

export async function excluirCompeticao(id: number): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  await db.delete(competicoes).where(eq(competicoes.id, id));
  atualizarSite();
  return { ok: "Excluída." };
}

/* ---------------- Partidas ---------------- */

export async function salvarPartida(_: Estado, fd: FormData): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  const id = num(fd, "id");
  const dataHora = txt(fd, "dataHora", 20);
  const adversarioId = num(fd, "adversarioId");
  if (!dataHora || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(dataHora)) return { erro: "Informe data e hora." };
  if (!adversarioId) return { erro: "Escolha o adversário." };
  const mando = umDe(fd, "mando", ["casa", "fora", "neutro"] as const) ?? "casa";
  let localId = num(fd, "localId");
  if (!localId && mando === "fora") {
    // jogo fora sem local informado: usa o campo do adversário
    const [adv] = await db.select({ localId: adversarios.localId }).from(adversarios).where(eq(adversarios.id, adversarioId)).limit(1);
    localId = adv?.localId ?? null;
  }
  const dados = {
    dataHora: deInputDataHora(dataHora),
    adversarioId,
    localId,
    competicaoId: num(fd, "competicaoId"),
    mando,
    arbitro: txt(fd, "arbitro", 120),
    obs: txt(fd, "obs", 2000),
    ...(fd.has("status") ? { status: umDe(fd, "status", ["agendada", "finalizada", "cancelada"] as const) ?? "agendada" } : {}),
  };
  let novoId = id;
  if (id) await db.update(partidas).set(dados).where(eq(partidas.id, id));
  else [{ id: novoId }] = await db.insert(partidas).values(dados).$returningId();
  atualizarSite();
  redirect(`/admin/partidas/${novoId}`);
}

export async function excluirPartida(id: number): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  await db.delete(partidas).where(eq(partidas.id, id));
  atualizarSite();
  redirect("/admin/partidas");
}

const esquemaSumula = z.object({
  partidaId: z.number().int().positive(),
  golsPro: z.number().int().min(0).max(99),
  golsContra: z.number().int().min(0).max(99),
  melhorEmCampoId: z.number().int().positive().nullable(),
  resumo: z.string().max(5000).nullable(),
  jogaram: z.array(z.number().int().positive()).max(60),
  eventos: z
    .array(
      z.object({
        tipo: z.enum(["gol", "amarelo", "vermelho"]),
        jogadorId: z.number().int().positive().nullable(),
        assistenteId: z.number().int().positive().nullable(),
        minuto: z.number().int().min(0).max(200).nullable(),
        penalti: z.boolean(),
        golContra: z.boolean(),
      }),
    )
    .max(80),
});
export type DadosSumula = z.infer<typeof esquemaSumula>;

/** Salva a súmula inteira de uma vez (placar, eventos, quem jogou, craque) e finaliza a partida. */
export async function salvarSumula(dados: DadosSumula): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  const parse = esquemaSumula.safeParse(dados);
  if (!parse.success) return { erro: "Dados da súmula inválidos." };
  const s = parse.data;

  for (const e of s.eventos) {
    if (e.tipo !== "gol" && !e.jogadorId) return { erro: "Todo cartão precisa de um jogador." };
    if (e.tipo === "gol" && !e.golContra && !e.jogadorId) return { erro: "Informe o autor de cada gol (ou marque como gol contra)." };
    if (e.assistenteId && e.assistenteId === e.jogadorId) return { erro: "O autor do gol não pode dar a própria assistência." };
  }
  const golsNaSumula = s.eventos.filter((e) => e.tipo === "gol").length;
  if (golsNaSumula > s.golsPro) return { erro: `Há ${golsNaSumula} gols na súmula, mas o placar marca ${s.golsPro}.` };

  // todo mundo que aparece na súmula jogou
  const jogaram = new Set(s.jogaram);
  for (const e of s.eventos) {
    if (e.jogadorId) jogaram.add(e.jogadorId);
    if (e.assistenteId) jogaram.add(e.assistenteId);
  }
  if (s.melhorEmCampoId) jogaram.add(s.melhorEmCampoId);

  await db.transaction(async (tx) => {
    await tx
      .update(partidas)
      .set({ golsPro: s.golsPro, golsContra: s.golsContra, melhorEmCampoId: s.melhorEmCampoId, resumo: s.resumo?.trim() || null, status: "finalizada" })
      .where(eq(partidas.id, s.partidaId));
    await tx.delete(eventos).where(eq(eventos.partidaId, s.partidaId));
    if (s.eventos.length)
      await tx.insert(eventos).values(s.eventos.map((e) => ({ ...e, partidaId: s.partidaId, jogadorId: e.golContra ? null : e.jogadorId })));

    // participações: marca quem jogou, mantendo convocação/respostas existentes
    await tx.update(participacoes).set({ jogou: false }).where(eq(participacoes.partidaId, s.partidaId));
    const ids = [...jogaram];
    if (ids.length) {
      const existentes = await tx
        .select({ jogadorId: participacoes.jogadorId })
        .from(participacoes)
        .where(and(eq(participacoes.partidaId, s.partidaId), inArray(participacoes.jogadorId, ids)));
      const jaTem = new Set(existentes.map((x) => x.jogadorId));
      if (jaTem.size)
        await tx.update(participacoes).set({ jogou: true }).where(and(eq(participacoes.partidaId, s.partidaId), inArray(participacoes.jogadorId, [...jaTem])));
      const novos = ids.filter((id) => !jaTem.has(id));
      if (novos.length)
        await tx.insert(participacoes).values(novos.map((jogadorId) => ({ partidaId: s.partidaId, jogadorId, convocado: false, jogou: true, token: novoToken() })));
    }
  });
  atualizarSite();
  return { ok: "Súmula salva. Estatísticas atualizadas!" };
}

/* ---------------- Convocação ---------------- */

function novoToken() {
  return randomBytes(18).toString("base64url");
}

export async function convocar(partidaId: number, jogadorIds: number[]): Promise<Estado> {
  await exigirAdmin("editor"); // time: editor ou admin
  const ids = [...new Set(jogadorIds.filter((x) => Number.isInteger(x) && x > 0))];
  await db.transaction(async (tx) => {
    // desconvoca quem saiu da lista (sem apagar quem jogou)
    await tx
      .update(participacoes)
      .set({ convocado: false })
      .where(and(eq(participacoes.partidaId, partidaId), ids.length ? notInArray(participacoes.jogadorId, ids) : undefined));
    await tx
      .delete(participacoes)
      .where(and(eq(participacoes.partidaId, partidaId), eq(participacoes.convocado, false), eq(participacoes.jogou, false), eq(participacoes.resposta, "pendente")));
    if (!ids.length) return;
    const existentes = await tx
      .select({ jogadorId: participacoes.jogadorId })
      .from(participacoes)
      .where(and(eq(participacoes.partidaId, partidaId), inArray(participacoes.jogadorId, ids)));
    const jaTem = new Set(existentes.map((x) => x.jogadorId));
    if (jaTem.size) await tx.update(participacoes).set({ convocado: true }).where(and(eq(participacoes.partidaId, partidaId), inArray(participacoes.jogadorId, [...jaTem])));
    const novos = ids.filter((id) => !jaTem.has(id));
    if (novos.length) await tx.insert(participacoes).values(novos.map((jogadorId) => ({ partidaId, jogadorId, convocado: true, token: novoToken() })));
  });
  revalidatePath(`/admin/partidas/${partidaId}`);
  revalidatePath(`/time/jogos/${partidaId}`);
  return { ok: `${ids.length} jogadores convocados.` };
}

export async function marcarResposta(partidaId: number, jogadorId: number, resposta: "pendente" | "confirmado" | "recusou") {
  await exigirAdmin("editor"); // time: editor ou admin
  await db.update(participacoes).set({ resposta }).where(and(eq(participacoes.partidaId, partidaId), eq(participacoes.jogadorId, jogadorId)));
  revalidatePath(`/admin/partidas/${partidaId}`);
}

/* ---------------- Configurações ---------------- */

export async function salvarConfig(_: Estado, fd: FormData): Promise<Estado> {
  await exigirAdmin("admin");
  const chaves = Object.keys(CONFIG_PADRAO) as ChaveConfig[];
  if (fd.has("valor_mensalidade") && paraCentavos(String(fd.get("valor_mensalidade"))) == null)
    return { erro: "Valor da mensalidade inválido. Use, por exemplo, 75,00." };
  if (fd.has("dia_vencimento")) {
    const dia = Number(fd.get("dia_vencimento"));
    if (!Number.isInteger(dia) || dia < 1 || dia > 28) return { erro: "Dia do vencimento deve ser entre 1 e 28." };
  }
  if (fd.has("limite_amarelos")) {
    const n = Number(fd.get("limite_amarelos"));
    if (!Number.isInteger(n) || n < 1 || n > 10) return { erro: "Amarelos para suspensão: entre 1 e 10." };
  }
  for (const chave of chaves) {
    if (!fd.has(chave)) continue;
    const limite = chave === "estatuto" ? 50_000 : chave === "bar_sobre" || chave === "bar_eventos" || chave === "bar_horarios" ? 3000 : 500;
    const valor = String(fd.get(chave) ?? "").slice(0, limite);
    await db.insert(configuracoes).values({ chave, valor }).onDuplicateKeyUpdate({ set: { valor } });
  }
  atualizarSite();
  return { ok: "Configurações salvas." };
}

export async function criarAdmin(_: Estado, fd: FormData): Promise<Estado> {
  await exigirAdmin("admin");
  const nome = txt(fd, "nome", 120);
  const email = txt(fd, "email", 190)?.toLowerCase();
  const senha = String(fd.get("senha") ?? "");
  const papel = umDe(fd, "papel", ["admin", "editor", "bar"] as const) ?? "editor";
  if (!nome || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "Informe nome e e-mail válidos." };
  const fraca = validarSenha(senha, { email, nome });
  if (fraca) return { erro: fraca };
  const [existe] = await db.select().from(admins).where(eq(admins.email, email)).limit(1);
  if (existe) return { erro: "Já existe um acesso com esse e-mail." };
  await db.insert(admins).values({ nome, email, papel, senhaHash: await hashSenha(senha) });
  revalidatePath("/admin/configuracoes");
  return { ok: `Acesso criado para ${nome}.` };
}

export async function alternarAdmin(id: number) {
  const eu = await exigirAdmin("admin");
  if (id === eu.id) return;
  const [a] = await db.select().from(admins).where(eq(admins.id, id)).limit(1);
  if (a) {
    await db.update(admins).set({ ativo: !a.ativo }).where(eq(admins.id, id));
    if (a.ativo) await revogarSessoes(id); // desativado: cai na hora em todos os aparelhos
  }
  revalidatePath("/admin/configuracoes");
}

export async function trocarSenha(_: Estado, fd: FormData): Promise<Estado> {
  const eu = await exigirAdmin();
  const atual = String(fd.get("atual") ?? "").slice(0, 200);
  const senha = String(fd.get("senha") ?? "").slice(0, 200);
  const [meu] = await db.select().from(admins).where(eq(admins.id, eu.id)).limit(1);
  if (!meu || !(await bcrypt.compare(atual, meu.senhaHash))) return { erro: "A senha atual está errada." };
  const fraca = validarSenha(senha, { email: meu.email, nome: meu.nome });
  if (fraca) return { erro: fraca };
  if (senha !== fd.get("confirmar")) return { erro: "As senhas não conferem." };
  await db.update(admins).set({ senhaHash: await hashSenha(senha) }).where(eq(admins.id, eu.id));
  // derruba qualquer outro aparelho que esteja logado e mantém só este
  await revogarSessoes(eu.id);
  await renovarMinhaSessao(eu.id);
  return { ok: "Senha alterada. Outros aparelhos conectados foram desconectados." };
}

/** Botão de pânico: desconecta todos os aparelhos (inclusive este). */
export async function sairDeTodos() {
  const eu = await exigirAdmin();
  await revogarSessoes(eu.id);
  await sair();
  redirect("/admin/entrar");
}
