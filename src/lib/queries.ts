import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { agoraLocal } from "@/lib/format";
import type { EventoS, ParticipacaoS, PartidaS } from "@/lib/stats";

const { partidas, eventos, participacoes, jogadores, adversarios, locais, competicoes } = schema;

/** Anos com partidas, do mais recente ao mais antigo (inclui o ano atual). */
export const temporadas = cache(async (): Promise<number[]> => {
  const rows = await db
    .selectDistinct({ ano: sql<number>`YEAR(${partidas.dataHora})` })
    .from(partidas)
    .orderBy(desc(sql`YEAR(${partidas.dataHora})`));
  const anos = new Set(rows.map((r) => Number(r.ano)));
  anos.add(new Date().getFullYear());
  return [...anos].sort((a, b) => b - a);
});

function filtroAno(ano?: number | null) {
  if (!ano) return undefined;
  return and(gte(partidas.dataHora, `${ano}-01-01 00:00:00`), lt(partidas.dataHora, `${ano + 1}-01-01 00:00:00`));
}

export type BaseStats = {
  partidas: PartidaS[];
  eventos: EventoS[];
  participacoes: ParticipacaoS[];
};

/** Carrega tudo que o motor de estatísticas precisa (partidas finalizadas). */
export const baseEstatisticas = cache(async (ano?: number | null): Promise<BaseStats> => {
  const ps = await db
    .select()
    .from(partidas)
    .where(and(eq(partidas.status, "finalizada"), filtroAno(ano)))
    .orderBy(asc(partidas.dataHora));
  const lista: PartidaS[] = ps
    .filter((p) => p.golsPro != null && p.golsContra != null)
    .map((p) => ({
      id: p.id,
      dataHora: p.dataHora,
      adversarioId: p.adversarioId,
      localId: p.localId,
      competicaoId: p.competicaoId,
      mando: p.mando,
      golsPro: p.golsPro!,
      golsContra: p.golsContra!,
      melhorEmCampoId: p.melhorEmCampoId,
    }));
  const ids = lista.map((p) => p.id);
  if (!ids.length) return { partidas: [], eventos: [], participacoes: [] };
  const [evs, parts] = await Promise.all([
    db.select().from(eventos).where(inArray(eventos.partidaId, ids)),
    db
      .select({ partidaId: participacoes.partidaId, jogadorId: participacoes.jogadorId, jogou: participacoes.jogou })
      .from(participacoes)
      .where(inArray(participacoes.partidaId, ids)),
  ]);
  return {
    partidas: lista,
    eventos: evs.map((e) => ({
      partidaId: e.partidaId,
      tipo: e.tipo,
      jogadorId: e.jogadorId,
      assistenteId: e.assistenteId,
      golContra: e.golContra,
      penalti: e.penalti,
    })),
    participacoes: parts,
  };
});

export const todosJogadores = cache(() =>
  db.select().from(jogadores).orderBy(desc(jogadores.ativo), asc(jogadores.numero), asc(jogadores.nome)),
);
export const todosAdversarios = cache(() => db.select().from(adversarios).orderBy(asc(adversarios.nome)));
export const todosLocais = cache(() => db.select().from(locais).orderBy(asc(locais.nome)));
export const todasCompeticoes = cache(() => db.select().from(competicoes).orderBy(asc(competicoes.nome)));

export async function mapas() {
  const [js, advs, locs, comps] = await Promise.all([
    todosJogadores(),
    todosAdversarios(),
    todosLocais(),
    todasCompeticoes(),
  ]);
  return {
    jogadores: new Map(js.map((j) => [j.id, j])),
    adversarios: new Map(advs.map((a) => [a.id, a])),
    locais: new Map(locs.map((l) => [l.id, l])),
    competicoes: new Map(comps.map((c) => [c.id, c])),
  };
}
export type Mapas = Awaited<ReturnType<typeof mapas>>;

/** Lista de partidas com adversário/local, para calendário e listas. */
export async function listarPartidas(opts: { ano?: number | null; status?: "agendada" | "finalizada" | "cancelada"; adversarioId?: number; ordem?: "asc" | "desc"; limite?: number } = {}) {
  const conds = [filtroAno(opts.ano)];
  if (opts.status) conds.push(eq(partidas.status, opts.status));
  if (opts.adversarioId) conds.push(eq(partidas.adversarioId, opts.adversarioId));
  const q = db
    .select({
      partida: partidas,
      adversario: adversarios,
      local: locais,
      competicao: competicoes,
    })
    .from(partidas)
    .innerJoin(adversarios, eq(adversarios.id, partidas.adversarioId))
    .leftJoin(locais, eq(locais.id, partidas.localId))
    .leftJoin(competicoes, eq(competicoes.id, partidas.competicaoId))
    .where(and(...conds))
    .orderBy(opts.ordem === "asc" ? asc(partidas.dataHora) : desc(partidas.dataHora));
  return opts.limite ? q.limit(opts.limite) : q;
}
export type PartidaLista = Awaited<ReturnType<typeof listarPartidas>>[number];

export async function proximaPartida() {
  const agora = agoraLocal(-180); // jogo em andamento ainda conta como "próximo"
  const [p] = await db
    .select({ partida: partidas, adversario: adversarios, local: locais, competicao: competicoes })
    .from(partidas)
    .innerJoin(adversarios, eq(adversarios.id, partidas.adversarioId))
    .leftJoin(locais, eq(locais.id, partidas.localId))
    .leftJoin(competicoes, eq(competicoes.id, partidas.competicaoId))
    .where(and(eq(partidas.status, "agendada"), gte(partidas.dataHora, agora)))
    .orderBy(asc(partidas.dataHora))
    .limit(1);
  return p ?? null;
}

/** Uma partida com adversário, local e competição (joins simples — MariaDB não tem LATERAL). */
export async function buscarPartida(id: number) {
  if (!Number.isInteger(id)) return null;
  const [r] = await db
    .select({ partida: partidas, adversario: adversarios, local: locais, competicao: competicoes })
    .from(partidas)
    .innerJoin(adversarios, eq(adversarios.id, partidas.adversarioId))
    .leftJoin(locais, eq(locais.id, partidas.localId))
    .leftJoin(competicoes, eq(competicoes.id, partidas.competicaoId))
    .where(eq(partidas.id, id))
    .limit(1);
  return r ? { ...r.partida, adversario: r.adversario, local: r.local, competicao: r.competicao } : null;
}
