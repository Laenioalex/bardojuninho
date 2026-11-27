/**
 * Motor de estatísticas — funções puras, sem banco.
 * Tudo é derivado das partidas finalizadas, dos eventos da súmula e das participações.
 */

export type Resultado = "V" | "E" | "D";

export type PartidaS = {
  id: number;
  dataHora: string;
  adversarioId: number;
  localId: number | null;
  competicaoId: number | null;
  mando: "casa" | "fora" | "neutro";
  golsPro: number;
  golsContra: number;
  melhorEmCampoId: number | null;
};

export type EventoS = {
  partidaId: number;
  tipo: "gol" | "amarelo" | "vermelho";
  jogadorId: number | null;
  assistenteId: number | null;
  golContra: boolean;
  penalti: boolean;
};

export type ParticipacaoS = { partidaId: number; jogadorId: number; jogou: boolean };

export function resultado(p: Pick<PartidaS, "golsPro" | "golsContra">): Resultado {
  return p.golsPro > p.golsContra ? "V" : p.golsPro === p.golsContra ? "E" : "D";
}

const porData = (a: PartidaS, b: PartidaS) => a.dataHora.localeCompare(b.dataHora) || a.id - b.id;

export function aproveitamento(v: number, e: number, jogos: number) {
  return jogos ? Math.round(((v * 3 + e) / (jogos * 3)) * 1000) / 10 : 0;
}

/* ------------------------------------------------------------------ */
/* Time                                                                 */
/* ------------------------------------------------------------------ */

export type ResumoTime = {
  jogos: number;
  v: number;
  e: number;
  d: number;
  gp: number;
  gc: number;
  saldo: number;
  aproveitamento: number;
  mediaGp: number;
  mediaGc: number;
  semSofrer: number;
  forma: { id: number; r: Resultado }[];
  sequenciaAtual: { r: Resultado; n: number } | null;
  invencibilidadeAtual: number;
  maiorSequenciaVitorias: number;
  maiorInvencibilidade: number;
  maiorVitoria: PartidaS | null;
  maiorDerrota: PartidaS | null;
};

export function resumoTime(lista: PartidaS[]): ResumoTime {
  const ps = [...lista].sort(porData);
  let v = 0, e = 0, d = 0, gp = 0, gc = 0, semSofrer = 0;
  let seqV = 0, maxSeqV = 0, invic = 0, maxInvic = 0;
  let maiorVitoria: PartidaS | null = null;
  let maiorDerrota: PartidaS | null = null;

  for (const p of ps) {
    const r = resultado(p);
    gp += p.golsPro;
    gc += p.golsContra;
    if (p.golsContra === 0) semSofrer++;
    if (r === "V") v++;
    else if (r === "E") e++;
    else d++;

    seqV = r === "V" ? seqV + 1 : 0;
    invic = r !== "D" ? invic + 1 : 0;
    maxSeqV = Math.max(maxSeqV, seqV);
    maxInvic = Math.max(maxInvic, invic);

    const saldo = p.golsPro - p.golsContra;
    if (saldo > 0 && (!maiorVitoria || saldo > maiorVitoria.golsPro - maiorVitoria.golsContra ||
      (saldo === maiorVitoria.golsPro - maiorVitoria.golsContra && p.golsPro > maiorVitoria.golsPro)))
      maiorVitoria = p;
    if (saldo < 0 && (!maiorDerrota || saldo < maiorDerrota.golsPro - maiorDerrota.golsContra))
      maiorDerrota = p;
  }

  let sequenciaAtual: ResumoTime["sequenciaAtual"] = null;
  if (ps.length) {
    const ultimo = resultado(ps[ps.length - 1]);
    let n = 0;
    for (let i = ps.length - 1; i >= 0 && resultado(ps[i]) === ultimo; i--) n++;
    sequenciaAtual = { r: ultimo, n };
  }

  const jogos = ps.length;
  return {
    jogos, v, e, d, gp, gc,
    saldo: gp - gc,
    aproveitamento: aproveitamento(v, e, jogos),
    mediaGp: jogos ? Math.round((gp / jogos) * 10) / 10 : 0,
    mediaGc: jogos ? Math.round((gc / jogos) * 10) / 10 : 0,
    semSofrer,
    forma: ps.slice(-5).map((p) => ({ id: p.id, r: resultado(p) })),
    sequenciaAtual,
    invencibilidadeAtual: invic,
    maiorSequenciaVitorias: maxSeqV,
    maiorInvencibilidade: maxInvic,
    maiorVitoria,
    maiorDerrota,
  };
}

/** Agrupa partidas por uma chave (mando, local, adversário, mês...) e resume cada grupo. */
export function resumoPor<K extends string | number>(
  ps: PartidaS[],
  chave: (p: PartidaS) => K | null,
): { chave: K; resumo: ResumoTime }[] {
  const grupos = new Map<K, PartidaS[]>();
  for (const p of ps) {
    const k = chave(p);
    if (k === null) continue;
    grupos.set(k, [...(grupos.get(k) ?? []), p]);
  }
  return [...grupos.entries()]
    .map(([chave, lista]) => ({ chave, resumo: resumoTime(lista) }))
    .sort((a, b) => b.resumo.jogos - a.resumo.jogos);
}

/* ------------------------------------------------------------------ */
/* Jogadores                                                            */
/* ------------------------------------------------------------------ */

export type StatJogador = {
  jogadorId: number;
  jogos: number;
  gols: number;
  assistencias: number;
  participacoes: number; // gols + assistências
  penaltis: number;
  amarelos: number;
  vermelhos: number;
  mvp: number;
  hatTricks: number;
  v: number;
  e: number;
  d: number;
  aproveitamentoCom: number;
  aproveitamentoSem: number | null;
  golsPorJogo: number;
  presenca: number; // % dos jogos do time
};

/** Quem jogou cada partida: participação marcada como "jogou" OU aparece na súmula. */
export function quemJogou(ps: PartidaS[], evs: EventoS[], parts: ParticipacaoS[]) {
  const ids = new Set(ps.map((p) => p.id));
  const mapa = new Map<number, Set<number>>();
  const add = (pid: number, jid: number | null) => {
    if (jid == null || !ids.has(pid)) return;
    if (!mapa.has(pid)) mapa.set(pid, new Set());
    mapa.get(pid)!.add(jid);
  };
  for (const pt of parts) if (pt.jogou) add(pt.partidaId, pt.jogadorId);
  for (const ev of evs) {
    add(ev.partidaId, ev.jogadorId);
    add(ev.partidaId, ev.assistenteId);
  }
  for (const p of ps) add(p.id, p.melhorEmCampoId);
  return mapa;
}

export function estatisticasJogadores(
  ps: PartidaS[],
  evs: EventoS[],
  parts: ParticipacaoS[],
): Map<number, StatJogador> {
  const ids = new Set(ps.map((p) => p.id));
  const eventos = evs.filter((e) => ids.has(e.partidaId));
  const jogou = quemJogou(ps, eventos, parts);
  const stats = new Map<number, StatJogador>();

  const get = (id: number) => {
    let s = stats.get(id);
    if (!s) {
      s = {
        jogadorId: id, jogos: 0, gols: 0, assistencias: 0, participacoes: 0, penaltis: 0,
        amarelos: 0, vermelhos: 0, mvp: 0, hatTricks: 0, v: 0, e: 0, d: 0,
        aproveitamentoCom: 0, aproveitamentoSem: null, golsPorJogo: 0, presenca: 0,
      };
      stats.set(id, s);
    }
    return s;
  };

  for (const p of ps) {
    const r = resultado(p);
    for (const jid of jogou.get(p.id) ?? []) {
      const s = get(jid);
      s.jogos++;
      if (r === "V") s.v++;
      else if (r === "E") s.e++;
      else s.d++;
    }
    if (p.melhorEmCampoId) get(p.melhorEmCampoId).mvp++;
  }

  const golsNaPartida = new Map<string, number>();
  for (const ev of eventos) {
    if (ev.tipo === "gol" && !ev.golContra && ev.jogadorId) {
      const s = get(ev.jogadorId);
      s.gols++;
      if (ev.penalti) s.penaltis++;
      const k = `${ev.partidaId}:${ev.jogadorId}`;
      golsNaPartida.set(k, (golsNaPartida.get(k) ?? 0) + 1);
    }
    if (ev.tipo === "gol" && ev.assistenteId) get(ev.assistenteId).assistencias++;
    if (ev.tipo === "amarelo" && ev.jogadorId) get(ev.jogadorId).amarelos++;
    if (ev.tipo === "vermelho" && ev.jogadorId) get(ev.jogadorId).vermelhos++;
  }
  for (const [k, n] of golsNaPartida) if (n >= 3) get(Number(k.split(":")[1])).hatTricks++;

  const total = resumoTime(ps);
  for (const s of stats.values()) {
    s.participacoes = s.gols + s.assistencias;
    s.aproveitamentoCom = aproveitamento(s.v, s.e, s.jogos);
    const semJ = total.jogos - s.jogos;
    s.aproveitamentoSem = semJ > 0 ? aproveitamento(total.v - s.v, total.e - s.e, semJ) : null;
    s.golsPorJogo = s.jogos ? Math.round((s.gols / s.jogos) * 100) / 100 : 0;
    s.presenca = total.jogos ? Math.round((s.jogos / total.jogos) * 100) : 0;
  }
  return stats;
}

export type Ranking = { jogadorId: number; valor: number; jogos: number }[];

export function ranking(
  stats: Map<number, StatJogador>,
  campo: keyof Pick<StatJogador, "gols" | "assistencias" | "participacoes" | "jogos" | "mvp" | "amarelos" | "vermelhos">,
  limite = 10,
): Ranking {
  return [...stats.values()]
    .filter((s) => s[campo] > 0)
    .sort((a, b) => b[campo] - a[campo] || a.jogos - b.jogos)
    .slice(0, limite)
    .map((s) => ({ jogadorId: s.jogadorId, valor: s[campo], jogos: s.jogos }));
}

/** "Dupla mais letal": quem dá assistência para quem. */
export function duplas(evs: EventoS[], limite = 5) {
  const cont = new Map<string, number>();
  for (const e of evs)
    if (e.tipo === "gol" && e.jogadorId && e.assistenteId && !e.golContra) {
      const k = `${e.assistenteId}>${e.jogadorId}`;
      cont.set(k, (cont.get(k) ?? 0) + 1);
    }
  return [...cont.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limite)
    .map(([k, n]) => {
      const [assistente, autor] = k.split(">").map(Number);
      return { assistenteId: assistente, autorId: autor, gols: n };
    });
}

/* ------------------------------------------------------------------ */
/* Marcos e conquistas                                                  */
/* ------------------------------------------------------------------ */

const MARCOS_GOLS = [1, 10, 25, 50, 75, 100, 150, 200];
const MARCOS_JOGOS = [1, 10, 25, 50, 100, 150, 200, 300];
const MARCOS_ASSIST = [10, 25, 50, 100];

export type Conquista = { titulo: string; detalhe: string };

export function conquistas(s: StatJogador): Conquista[] {
  const lista: Conquista[] = [];
  const maior = (marcos: number[], v: number) => [...marcos].reverse().find((m) => v >= m);
  const g = maior(MARCOS_GOLS, s.gols);
  if (g) lista.push({ titulo: g === 1 ? "Primeiro gol" : `${g} gols`, detalhe: `${s.gols} gols pelo clube` });
  const j = maior(MARCOS_JOGOS, s.jogos);
  if (j && j > 1) lista.push({ titulo: `${j} jogos`, detalhe: `${s.jogos} partidas disputadas` });
  const a = maior(MARCOS_ASSIST, s.assistencias);
  if (a) lista.push({ titulo: `Garçom ${a}`, detalhe: `${s.assistencias} assistências` });
  if (s.hatTricks) lista.push({ titulo: "Hat-trick", detalhe: `${s.hatTricks}× três gols ou mais num jogo` });
  if (s.mvp >= 3) lista.push({ titulo: "Craque do jogo", detalhe: `${s.mvp}× melhor em campo` });
  if (s.jogos >= 10 && s.amarelos === 0 && s.vermelhos === 0)
    lista.push({ titulo: "Fair play", detalhe: "Nenhum cartão em 10+ jogos" });
  return lista;
}

/** Marcos que o jogador está perto de bater (para destacar na home). */
export function proximosMarcos(s: StatJogador, distancia = 2) {
  const out: { tipo: "gols" | "jogos" | "assistencias"; marco: number; faltam: number }[] = [];
  const checa = (tipo: "gols" | "jogos" | "assistencias", marcos: number[], v: number) => {
    const prox = marcos.find((m) => m > v && m >= 10);
    if (prox && prox - v <= distancia) out.push({ tipo, marco: prox, faltam: prox - v });
  };
  checa("gols", MARCOS_GOLS, s.gols);
  checa("jogos", MARCOS_JOGOS, s.jogos);
  checa("assistencias", MARCOS_ASSIST, s.assistencias);
  return out;
}

/* ------------------------------------------------------------------ */
/* Disciplina                                                           */
/* ------------------------------------------------------------------ */

/**
 * Situação disciplinar com base na última partida finalizada do time.
 * - suspenso: recebeu vermelho na última partida, ou completou o ciclo de amarelos nela
 * - pendurado: está a um amarelo de completar o ciclo
 */
export function disciplina(ps: PartidaS[], evs: EventoS[], limiteAmarelos = 3) {
  const ordenadas = [...ps].sort(porData);
  const ultima = ordenadas[ordenadas.length - 1];
  const amarelos = new Map<number, number>();
  const suspensos = new Map<number, string>();

  for (const p of ordenadas) {
    for (const ev of evs.filter((e) => e.partidaId === p.id && e.jogadorId)) {
      const jid = ev.jogadorId!;
      if (ev.tipo === "amarelo") {
        const n = (amarelos.get(jid) ?? 0) + 1;
        amarelos.set(jid, n);
        if (p === ultima && n % limiteAmarelos === 0) suspensos.set(jid, `${limiteAmarelos}º amarelo`);
      }
      if (ev.tipo === "vermelho" && p === ultima) suspensos.set(jid, "Cartão vermelho");
    }
  }
  const pendurados = [...amarelos.entries()]
    .filter(([jid, n]) => n % limiteAmarelos === limiteAmarelos - 1 && !suspensos.has(jid))
    .map(([jid]) => jid);
  return {
    suspensos: [...suspensos.entries()].map(([jogadorId, motivo]) => ({ jogadorId, motivo })),
    pendurados,
  };
}
