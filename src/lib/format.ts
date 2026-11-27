/**
 * Datas são guardadas como "hora de parede" de Brasília: "YYYY-MM-DD HH:MM:SS".
 * Nada aqui depende do fuso do servidor.
 */
export const FUSO = "America/Sao_Paulo";

export function agoraLocal(deslocamentoMin = 0): string {
  const d = new Date(Date.now() + deslocamentoMin * 60_000);
  const partes = new Intl.DateTimeFormat("sv-SE", {
    timeZone: FUSO,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: false,
  }).format(d);
  return partes.replace("T", " ");
}

function partes(s: string) {
  const [data, hora = "00:00:00"] = s.split(/[ T]/);
  const [a, m, d] = data.split("-").map(Number);
  const [h, mi] = hora.split(":").map(Number);
  return { a, m, d, h, mi };
}

const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const MESES_LONGOS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export function diaSemana(s: string) {
  const { a, m, d } = partes(s);
  return DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
}

/** "sáb, 14 mar" */
export function dataCurta(s: string) {
  const { m, d } = partes(s);
  return `${diaSemana(s)}, ${d} ${MESES[m - 1]}`;
}

/** "14/03/2026" */
export function dataBR(s: string | null | undefined) {
  if (!s) return "";
  const { a, m, d } = partes(s);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${a}`;
}

/** "15h30" */
export function hora(s: string) {
  const { h, mi } = partes(s);
  return `${h}h${mi ? String(mi).padStart(2, "0") : ""}`;
}

export function ano(s: string) {
  return partes(s).a;
}

export function mes(s: string) {
  return partes(s).m;
}

/** Valor para <input type="datetime-local"> */
export function paraInputDataHora(s: string | null | undefined) {
  return s ? s.slice(0, 16).replace(" ", "T") : "";
}

export function deInputDataHora(v: string) {
  return v.replace("T", " ") + (v.length === 16 ? ":00" : "");
}

export function idade(nascimento: string | null | undefined) {
  if (!nascimento) return null;
  const { a, m, d } = partes(nascimento);
  const hoje = partes(agoraLocal());
  let i = hoje.a - a;
  if (hoje.m < m || (hoje.m === m && hoje.d < d)) i--;
  return i;
}

/** Diferença em minutos entre duas horas de parede. */
export function minutosAte(s: string, de = agoraLocal()) {
  const toMs = (x: string) => {
    const p = partes(x);
    return Date.UTC(p.a, p.m - 1, p.d, p.h, p.mi);
  };
  return Math.round((toMs(s) - toMs(de)) / 60_000);
}

export function soDigitos(v: string | null | undefined) {
  return (v ?? "").replace(/\D/g, "");
}

/** Link wa.me com DDI 55 quando faltar. */
export function linkWhatsapp(numero: string | null | undefined, texto?: string) {
  let n = soDigitos(numero);
  if (n && n.length <= 11) n = "55" + n;
  const base = n ? `https://wa.me/${n}` : "https://wa.me/";
  return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
}

export const POSICAO_NOME: Record<string, string> = {
  GOL: "Goleiro",
  LAT: "Lateral",
  ZAG: "Zagueiro",
  VOL: "Volante",
  MEI: "Meia",
  ATA: "Atacante",
};

export const MANDO_NOME = { casa: "Mandante", fora: "Visitante", neutro: "Campo neutro" } as const;
