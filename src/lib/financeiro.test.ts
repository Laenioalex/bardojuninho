import { test } from "node:test";
import assert from "node:assert/strict";
import { caixaPorMes, competenciaAnterior, devedores, paraCentavos, reais, resumoCaixa, resumoMes, saldoAte, situacao, type MensalidadeF } from "./financeiro";

test("conversão de valores em reais", () => {
  assert.equal(paraCentavos("25"), 2500);
  assert.equal(paraCentavos("25,5"), 2550);
  assert.equal(paraCentavos("25,50"), 2550);
  assert.equal(paraCentavos("R$ 1.234,56"), 123456);
  assert.equal(paraCentavos("1.234"), 123400);
  assert.equal(paraCentavos("25.50"), 2550);
  assert.equal(paraCentavos("abc"), null);
  assert.equal(paraCentavos("-10"), null);
  assert.equal(paraCentavos(""), null);
  assert.equal(reais(123456), "R$ 1.234,56");
  assert.equal(reais(-500), "-R$ 5,00");
  assert.equal(reais(500, true), "+R$ 5,00");
});

test("competência anterior atravessa o ano", () => {
  assert.equal(competenciaAnterior("2026-01"), "2025-12");
  assert.equal(competenciaAnterior("2026-03", 2), "2026-01");
});

test("caixa: totais, saldo até data e por mês", () => {
  const ls = [
    { data: "2026-01-05", tipo: "entrada" as const, categoria: "Mensalidade", valorCentavos: 7500 },
    { data: "2026-01-10", tipo: "saida" as const, categoria: "Arbitragem", valorCentavos: 12000 },
    { data: "2026-02-03", tipo: "entrada" as const, categoria: "Mensalidade", valorCentavos: 7500 },
  ];
  const r = resumoCaixa(ls);
  assert.deepEqual([r.entradas, r.saidas, r.saldo], [15000, 12000, 3000]);
  assert.equal(saldoAte(ls, "2026-01-31"), -4500);
  assert.deepEqual(caixaPorMes(ls).map((m) => m.competencia), ["2026-01", "2026-02"]);
});

test("mensalidades: situação, devedores e resumo do mês", () => {
  const m = (jogadorId: number, competencia: string, extra: Partial<MensalidadeF> = {}): MensalidadeF => ({
    jogadorId, competencia, valorCentavos: 7500, isento: false, pagoEm: null, ...extra,
  });
  const hoje = "2026-03-15";
  assert.equal(situacao(m(1, "2026-03"), hoje, 10), "atrasada");
  assert.equal(situacao(m(1, "2026-03"), hoje, 20), "aberta");
  assert.equal(situacao(m(1, "2026-03", { pagoEm: "2026-03-02" }), hoje, 10), "paga");
  assert.equal(situacao(m(1, "2026-03", { isento: true }), hoje, 10), "isenta");

  const ms = [m(1, "2026-01"), m(1, "2026-02"), m(2, "2026-02", { pagoEm: "2026-02-05" }), m(3, "2026-02"), m(4, "2026-02", { isento: true })];
  const d = devedores(ms, hoje, 10);
  assert.deepEqual(d.map((x) => [x.jogadorId, x.meses.length, x.total]), [[1, 2, 15000], [3, 1, 7500]]);

  const fev = resumoMes(ms.filter((x) => x.competencia === "2026-02"), hoje, 10);
  assert.deepEqual(fev, { previsto: 22500, recebido: 7500, pendente: 15000, pagas: 1, abertas: 0, atrasadas: 2, isentas: 1 });
});
