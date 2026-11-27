/** Regras do financeiro simples — funções puras, valores sempre em centavos (inteiros). */

export function reais(centavos: number, sinal = false) {
  const s = (Math.abs(centavos) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const prefixo = centavos < 0 ? "-" : sinal && centavos > 0 ? "+" : "";
  return `${prefixo}R$ ${s}`;
}

/** "25" | "25,5" | "25,50" | "1.234,56" | "R$ 1.234,56" | "25.50" → centavos. Inválido → null. */
export function paraCentavos(v: string | null | undefined): number | null {
  if (!v) return null;
  let t = v.replace(/R\$|\s/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ""); // "1.234" = mil e duzentos
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

/** Competência "YYYY-MM" a partir de uma data "YYYY-MM-DD..." */
export const competenciaDe = (data: string) => data.slice(0, 7);

export function competenciaAnterior(c: string, n = 1) {
  const [a, m] = c.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 - n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const nomeCompetencia = (c: string) => `${MESES[Number(c.slice(5, 7)) - 1]}/${c.slice(0, 4)}`;

/* ---------------- Caixa ---------------- */

export type LancamentoF = { data: string; tipo: "entrada" | "saida"; categoria: string; valorCentavos: number };

export function resumoCaixa(ls: LancamentoF[]) {
  let entradas = 0, saidas = 0;
  const porCategoria = new Map<string, { tipo: "entrada" | "saida"; total: number }>();
  for (const l of ls) {
    if (l.tipo === "entrada") entradas += l.valorCentavos;
    else saidas += l.valorCentavos;
    const c = porCategoria.get(l.categoria) ?? { tipo: l.tipo, total: 0 };
    c.total += l.valorCentavos;
    porCategoria.set(l.categoria, c);
  }
  return {
    entradas,
    saidas,
    saldo: entradas - saidas,
    porCategoria: [...porCategoria.entries()].map(([categoria, v]) => ({ categoria, ...v })).sort((a, b) => b.total - a.total),
  };
}

/** Saldo acumulado até (e incluindo) uma data. */
export function saldoAte(ls: LancamentoF[], data: string) {
  return ls.filter((l) => l.data <= data).reduce((s, l) => s + (l.tipo === "entrada" ? l.valorCentavos : -l.valorCentavos), 0);
}

/** Entradas e saídas por mês, para o gráfico. */
export function caixaPorMes(ls: LancamentoF[]) {
  const m = new Map<string, { competencia: string; entradas: number; saidas: number }>();
  for (const l of ls) {
    const c = competenciaDe(l.data);
    const v = m.get(c) ?? { competencia: c, entradas: 0, saidas: 0 };
    if (l.tipo === "entrada") v.entradas += l.valorCentavos;
    else v.saidas += l.valorCentavos;
    m.set(c, v);
  }
  return [...m.values()].sort((a, b) => a.competencia.localeCompare(b.competencia));
}

/* ---------------- Mensalidades ---------------- */

export type MensalidadeF = { jogadorId: number; competencia: string; valorCentavos: number; isento: boolean; pagoEm: string | null };

export type SituacaoMensal = "paga" | "isenta" | "aberta" | "atrasada";

/** Aberta = mês corrente ainda dentro do prazo; atrasada = venceu e não foi paga. */
export function situacao(m: MensalidadeF, hoje: string, diaVencimento: number): SituacaoMensal {
  if (m.isento) return "isenta";
  if (m.pagoEm) return "paga";
  const vencimento = `${m.competencia}-${String(Math.min(Math.max(diaVencimento, 1), 28)).padStart(2, "0")}`;
  return hoje.slice(0, 10) > vencimento ? "atrasada" : "aberta";
}

/** Quem deve: meses atrasados por jogador, do maior devedor para o menor. */
export function devedores(ms: MensalidadeF[], hoje: string, diaVencimento: number) {
  const d = new Map<number, { jogadorId: number; meses: string[]; total: number }>();
  for (const m of ms) {
    if (situacao(m, hoje, diaVencimento) !== "atrasada") continue;
    const v = d.get(m.jogadorId) ?? { jogadorId: m.jogadorId, meses: [], total: 0 };
    v.meses.push(m.competencia);
    v.total += m.valorCentavos;
    d.set(m.jogadorId, v);
  }
  return [...d.values()].map((v) => ({ ...v, meses: v.meses.sort() })).sort((a, b) => b.total - a.total);
}

export function resumoMes(ms: MensalidadeF[], hoje: string, diaVencimento: number) {
  const r = { previsto: 0, recebido: 0, pendente: 0, pagas: 0, abertas: 0, atrasadas: 0, isentas: 0 };
  for (const m of ms) {
    const s = situacao(m, hoje, diaVencimento);
    if (s === "isenta") { r.isentas++; continue; }
    r.previsto += m.valorCentavos;
    if (s === "paga") { r.pagas++; r.recebido += m.valorCentavos; }
    else { r.pendente += m.valorCentavos; if (s === "atrasada") r.atrasadas++; else r.abertas++; }
  }
  return r;
}
