/** Textos prontos para WhatsApp e crônica automática — sem IA, a partir dos dados. */
import { dataCurta, hora } from "./format";

type InfoJogo = {
  clube: string;
  adversario: string;
  dataHora: string;
  local?: string | null;
  mapsUrl?: string | null;
  competicao?: string | null;
  mando: "casa" | "fora" | "neutro";
};

function cabecalho(j: InfoJogo) {
  const linhas = [
    `⚽ *${j.clube} x ${j.adversario}*`,
    `📅 ${capital(dataCurta(j.dataHora))} às ${hora(j.dataHora)}`,
  ];
  if (j.local) linhas.push(`📍 ${j.local}${j.mapsUrl ? `\n${j.mapsUrl}` : ""}`);
  if (j.competicao) linhas.push(`🏆 ${j.competicao}`);
  return linhas.join("\n");
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function textoConvocacaoIndividual(j: InfoJogo, nome: string, link: string) {
  return `Fala, ${nome}! Você está convocado:\n\n${cabecalho(j)}\n\nConfirma presença aqui 👇\n${link}`;
}

export function textoGrupo(j: InfoJogo, confirmados: string[], pendentes: string[], linkSite?: string) {
  let t = `${cabecalho(j)}\n\n✅ *Confirmados (${confirmados.length})*\n`;
  t += confirmados.length ? confirmados.map((n, i) => `${i + 1}. ${n}`).join("\n") : "—";
  if (pendentes.length) t += `\n\n⏳ *Falta responder:* ${pendentes.join(", ")}`;
  if (linkSite) t += `\n\n${linkSite}`;
  return t;
}

export type GolTexto = { autor: string | null; assistente: string | null; minuto: number | null; penalti: boolean; golContra: boolean };

export function textoResultado(j: InfoJogo, golsPro: number, golsContra: number, gols: GolTexto[], craque: string | null, linkSite?: string) {
  const r = golsPro > golsContra ? "VITÓRIA! 🔥" : golsPro === golsContra ? "Empate." : "Derrota.";
  let t = `🏁 *Fim de jogo — ${r}*\n\n*${j.clube} ${golsPro} x ${golsContra} ${j.adversario}*\n`;
  const autores = agruparAutores(gols);
  if (autores.length) t += `\n⚽ ${autores.join(", ")}`;
  if (craque) t += `\n⭐ Craque do jogo: ${craque}`;
  if (linkSite) t += `\n\n📊 Súmula e estatísticas: ${linkSite}`;
  return t;
}

function agruparAutores(gols: GolTexto[]) {
  const cont = new Map<string, number>();
  for (const g of gols) {
    const n = g.golContra ? "Gol contra" : g.autor ?? "?";
    cont.set(n, (cont.get(n) ?? 0) + 1);
  }
  return [...cont.entries()].map(([n, c]) => (c > 1 ? `${n} (${c})` : n));
}

const lista = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);

/** Crônica automática: um parágrafo descrevendo o jogo a partir da súmula. */
export function cronica(j: InfoJogo, golsPro: number, golsContra: number, gols: GolTexto[], craque: string | null, contexto: { sequencia?: string; h2h?: string } = {}) {
  const saldo = golsPro - golsContra;
  const onde = j.mando === "casa" ? "em casa" : j.mando === "fora" ? "fora de casa" : "em campo neutro";
  let abertura: string;
  if (saldo >= 4) abertura = `Que atropelo! O ${j.clube} não tomou conhecimento do ${j.adversario} e venceu por ${golsPro} a ${golsContra} ${onde}.`;
  else if (saldo >= 2) abertura = `Vitória com autoridade: ${j.clube} ${golsPro} x ${golsContra} ${j.adversario}, ${onde}.`;
  else if (saldo === 1) abertura = `Na raça! O ${j.clube} suou, mas bateu o ${j.adversario} por ${golsPro} a ${golsContra} ${onde}.`;
  else if (saldo === 0) abertura = golsPro === 0 ? `Jogo truncado ${onde}: ${j.clube} e ${j.adversario} ficaram no 0 a 0.` : `Empate em ${golsPro} a ${golsContra} com o ${j.adversario}, ${onde}.`;
  else if (saldo >= -2) abertura = `Não deu dessa vez. O ${j.clube} perdeu para o ${j.adversario} por ${golsContra} a ${golsPro} ${onde}.`;
  else abertura = `Dia para esquecer: derrota por ${golsContra} a ${golsPro} para o ${j.adversario} ${onde}.`;

  const frases = [abertura];
  const autores = agruparAutores(gols.filter((g) => !g.golContra));
  const hat = [...new Map(gols.filter((g) => g.autor).map((g) => [g.autor!, gols.filter((x) => x.autor === g.autor).length])).entries()].find(([, n]) => n >= 3);
  if (hat) frases.push(`${hat[0]} foi o nome da partida com ${hat[1] === 3 ? "um hat-trick" : `${hat[1]} gols`}.`);
  else if (autores.length) frases.push(`${autores.length === 1 ? "O gol foi de" : "Os gols foram de"} ${lista(autores)}.`);
  const contra = gols.filter((g) => g.golContra).length;
  if (contra) frases.push(contra === 1 ? "O adversário ainda deu uma ajudinha com um gol contra." : `O adversário ainda marcou ${contra} contra.`);
  const garcons = [...new Set(gols.map((g) => g.assistente).filter((x): x is string => !!x))];
  if (garcons.length) frases.push(`Nas assistências, destaque para ${lista(garcons)}.`);
  if (craque && !hat) frases.push(`${craque} foi eleito o craque do jogo.`);
  if (contexto.sequencia) frases.push(contexto.sequencia);
  if (contexto.h2h) frases.push(contexto.h2h);
  return frases.join(" ");
}

/** Lembrete de mensalidade, educado, com os meses em aberto e a chave PIX. */
export function textoCobranca(nome: string, clube: string, meses: string[], total: string, pix?: string) {
  const lista = meses.length === 1 ? `a mensalidade de *${meses[0]}*` : `as mensalidades de *${meses.join(", ")}*`;
  let t = `Fala, ${nome}! Passando para lembrar que ${lista} do ${clube} ainda está${meses.length > 1 ? "ão" : ""} em aberto: *${total}*.`;
  if (pix) t += `\n\nPIX: ${pix}`;
  t += "\n\nSe já pagou, me avisa que eu dou baixa. Valeu! ⚽";
  return t;
}
