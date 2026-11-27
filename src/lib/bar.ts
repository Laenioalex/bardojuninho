/** Horário de funcionamento do bar — funções puras (sem banco, sem fuso do servidor). */

export const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const;
export type Dia = (typeof DIAS)[number];
export const NOME_DIA: Record<Dia, string> = { dom: "Domingo", seg: "Segunda", ter: "Terça", qua: "Quarta", qui: "Quinta", sex: "Sexta", sab: "Sábado" };

export type Turno = { abre: string; fecha: string }; // "18:00" – "02:00" (passa da meia-noite)
export type Horarios = Record<Dia, Turno | null>;

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const horariosVazios = (): Horarios => ({ dom: null, seg: null, ter: null, qua: null, qui: null, sex: null, sab: null });

export function lerHorarios(json: string | null | undefined): Horarios {
  const h = horariosVazios();
  if (!json) return h;
  try {
    const obj = JSON.parse(json) as Record<string, unknown>;
    for (const d of DIAS) {
      const t = obj[d] as Turno | null | undefined;
      if (t && HHMM.test(t.abre) && HHMM.test(t.fecha) && t.abre !== t.fecha) h[d] = { abre: t.abre, fecha: t.fecha };
    }
  } catch {
    /* JSON inválido = sem horários */
  }
  return h;
}

export const temHorarios = (h: Horarios) => DIAS.some((d) => h[d]);

const min = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Dia da semana de uma data "YYYY-MM-DD ..." (hora de parede). */
export function diaDe(data: string): Dia {
  const [a, m, d] = data.slice(0, 10).split("-").map(Number);
  return DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
}

/**
 * Está aberto em `agora` ("YYYY-MM-DD HH:MM:SS", Brasília)?
 * Considera o turno de hoje e a "sobra" do turno de ontem que passou da meia-noite.
 */
export function estadoAgora(h: Horarios, agora: string): { aberto: boolean; texto: string } {
  const hoje = diaDe(agora);
  const ontem = DIAS[(DIAS.indexOf(hoje) + 6) % 7];
  const m = min(agora.slice(11, 16));

  const tOntem = h[ontem];
  if (tOntem && min(tOntem.fecha) < min(tOntem.abre) && m < min(tOntem.fecha))
    return { aberto: true, texto: `Aberto agora · fecha às ${tOntem.fecha}` };

  const t = h[hoje];
  if (t) {
    const abre = min(t.abre), fecha = min(t.fecha);
    const virada = fecha < abre;
    if (m >= abre && (virada || m < fecha)) return { aberto: true, texto: `Aberto agora · fecha às ${t.fecha}` };
    if (m < abre) return { aberto: false, texto: `Fechado · abre hoje às ${t.abre}` };
  }
  // próximo dia com horário
  for (let i = 1; i <= 7; i++) {
    const d = DIAS[(DIAS.indexOf(hoje) + i) % 7];
    const prox = h[d];
    if (prox) return { aberto: false, texto: `Fechado · abre ${i === 1 ? "amanhã" : NOME_DIA[d].toLowerCase()} às ${prox.abre}` };
  }
  return { aberto: false, texto: "Horários a confirmar" };
}

/** Agrupa dias seguidos com o mesmo horário: "Ter a Sex · 18:00–23:00". */
export function resumoHorarios(h: Horarios) {
  const ordem: Dia[] = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"];
  const curto: Record<Dia, string> = { dom: "Dom", seg: "Seg", ter: "Ter", qua: "Qua", qui: "Qui", sex: "Sex", sab: "Sáb" };
  const linhas: { dias: string; horario: string }[] = [];
  let i = 0;
  while (i < ordem.length) {
    const t = h[ordem[i]];
    const chave = t ? `${t.abre}–${t.fecha}` : "Fechado";
    let j = i;
    while (j + 1 < ordem.length && (h[ordem[j + 1]] ? `${h[ordem[j + 1]]!.abre}–${h[ordem[j + 1]]!.fecha}` : "Fechado") === chave) j++;
    linhas.push({ dias: i === j ? curto[ordem[i]] : `${curto[ordem[i]]} a ${curto[ordem[j]]}`, horario: chave });
    i = j + 1;
  }
  return linhas;
}

/** Âncora de uma categoria no cardápio: "Porções" → "porcoes". */
export function slugCategoria(nome: string) {
  return nome.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** Emoji de uma categoria do cardápio, pelo nome. */
export function emojiCategoria(nome: string) {
  const n = nome.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(); // tira acentos
  if (n.includes("espetipao")) return "🥖";
  if (n.includes("espet")) return "🍢";
  if (n.includes("hamb") || n.includes("lanche") || n.includes("burger")) return "🍔";
  if (n.includes("porc")) return "🍟";
  if (n.includes("janta") || n.includes("almoco") || n.includes("prato")) return "🍽️";
  if (n.includes("bebida") || n.includes("cerveja") || n.includes("drink")) return "🍺";
  if (n.includes("doce") || n.includes("sobremesa")) return "🍰";
  return "⭐";
}
