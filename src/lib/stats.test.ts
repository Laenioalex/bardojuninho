import { test } from "node:test";
import assert from "node:assert/strict";
import {
  resumoTime,
  estatisticasJogadores,
  duplas,
  disciplina,
  proximosMarcos,
  ranking,
  type PartidaS,
  type EventoS,
} from "./stats";

const p = (id: number, gp: number, gc: number, extra: Partial<PartidaS> = {}): PartidaS => ({
  id,
  dataHora: `2026-01-${String(id).padStart(2, "0")} 10:00:00`,
  adversarioId: 1,
  localId: null,
  competicaoId: null,
  mando: "casa",
  golsPro: gp,
  golsContra: gc,
  melhorEmCampoId: null,
  ...extra,
});
const gol = (partidaId: number, jogadorId: number | null, assistenteId: number | null = null): EventoS => ({
  partidaId, tipo: "gol", jogadorId, assistenteId, golContra: jogadorId === null, penalti: false,
});

test("resumo do time: V/E/D, aproveitamento, sequências", () => {
  const r = resumoTime([p(1, 3, 0), p(2, 1, 1), p(3, 4, 1), p(4, 2, 0), p(5, 0, 2)]);
  assert.equal(r.jogos, 5);
  assert.deepEqual([r.v, r.e, r.d], [3, 1, 1]);
  assert.equal(r.aproveitamento, 66.7);
  assert.equal(r.saldo, 6);
  assert.equal(r.semSofrer, 2);
  assert.equal(r.maiorInvencibilidade, 4);
  assert.equal(r.maiorSequenciaVitorias, 2);
  assert.deepEqual(r.sequenciaAtual, { r: "D", n: 1 });
  assert.equal(r.invencibilidadeAtual, 0);
  assert.equal(r.maiorVitoria?.id, 3); // 4x1 vence 3x0 no desempate por gols marcados
  assert.deepEqual(r.forma.map((f) => f.r), ["V", "E", "V", "V", "D"]);
});

test("resumo vazio não quebra", () => {
  const r = resumoTime([]);
  assert.equal(r.jogos, 0);
  assert.equal(r.aproveitamento, 0);
  assert.equal(r.sequenciaAtual, null);
});

test("jogadores: gols, assistências, hat-trick, presença e aproveitamento com/sem", () => {
  const ps = [p(1, 3, 0), p(2, 0, 1), p(3, 1, 1)];
  const evs = [gol(1, 10, 11), gol(1, 10), gol(1, 10, 11), gol(3, null)];
  const parts = [
    { partidaId: 1, jogadorId: 11, jogou: true },
    { partidaId: 2, jogadorId: 11, jogou: true },
    { partidaId: 2, jogadorId: 10, jogou: false },
    { partidaId: 3, jogadorId: 11, jogou: true },
  ];
  const st = estatisticasJogadores(ps, evs, parts);
  const a = st.get(10)!;
  assert.equal(a.gols, 3);
  assert.equal(a.hatTricks, 1);
  assert.equal(a.jogos, 1); // só aparece na súmula do jogo 1
  assert.equal(a.aproveitamentoCom, 100);
  assert.equal(a.aproveitamentoSem, 16.7); // 1 empate e 1 derrota sem ele
  const b = st.get(11)!;
  assert.equal(b.assistencias, 2);
  assert.equal(b.jogos, 3);
  assert.equal(b.presenca, 100);
  assert.equal(b.aproveitamentoSem, null);
  assert.equal(ranking(st, "gols")[0].jogadorId, 10);
});

test("duplas mais letais", () => {
  const d = duplas([gol(1, 10, 11), gol(1, 10, 11), gol(2, 12, 11), gol(2, 10)]);
  assert.deepEqual(d[0], { assistenteId: 11, autorId: 10, gols: 2 });
});

test("disciplina: suspenso por vermelho e por 3º amarelo; pendurado", () => {
  const ps = [p(1, 1, 0), p(2, 1, 0), p(3, 1, 0)];
  const am = (partidaId: number, jogadorId: number): EventoS => ({
    partidaId, tipo: "amarelo", jogadorId, assistenteId: null, golContra: false, penalti: false,
  });
  const evs: EventoS[] = [
    am(1, 1), am(2, 1), am(3, 1), // 3º amarelo na última
    am(1, 2), am(2, 2), // pendurado
    { partidaId: 3, tipo: "vermelho", jogadorId: 3, assistenteId: null, golContra: false, penalti: false },
  ];
  const r = disciplina(ps, evs, 3);
  assert.deepEqual(r.suspensos.map((s) => s.jogadorId).sort(), [1, 3]);
  assert.deepEqual(r.pendurados, [2]);
});

test("próximos marcos", () => {
  const base = estatisticasJogadores([p(1, 1, 0)], [gol(1, 5)], []).get(5)!;
  assert.deepEqual(proximosMarcos({ ...base, gols: 48 }), [{ tipo: "gols", marco: 50, faltam: 2 }]);
  assert.deepEqual(proximosMarcos({ ...base, gols: 40 }), []);
});
