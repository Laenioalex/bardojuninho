import "server-only";
import { cache } from "react";
import { db, schema } from "@/lib/db";

export const CONFIG_PADRAO = {
  nome_clube: "Bar do Juninho FC",
  nome_curto: "Bar do Juninho",
  slogan: "Futebol, resenha e espetinho.",
  cidade: "",
  instagram: "veteranodojuninho",
  whatsapp_contato: "",
  limite_amarelos: "3",
  estatuto: "",
  ano_fundacao: "",
  valor_mensalidade: "75,00",
  dia_vencimento: "10",
  chave_pix: "",
  // ---- Bar ----
  bar_nome: "Bar do Juninho",
  bar_slogan: "Espetinho, espetipão, hambúrguer, porções e janta. Cerveja gelada, sinuca e bocha pra fechar a noite!",
  bar_sobre: "Ponto de encontro da galera no Rio Maina, em Criciúma. Aqui sai espetinho, espetipão, hambúrguer, porções e janta, com bebida gelada, mesa de sinuca e cancha de bocha de carpete. Vai comemorar? É só reservar.",
  bar_endereco: "Rua Francisco Assis Macarini, 500",
  bar_bairro: "Rio Maina",
  bar_cidade: "Criciúma - SC",
  bar_whatsapp: "+55 48 99103-4361",
  bar_instagram: "bardojuninhocri",
  bar_maps_url: "",
  bar_horarios: "",
  bar_eventos: "Vai comemorar o aniversário, juntar a turma ou fazer uma confraternização? Reserve seu espaço no Juninho: mesa, sinuca ou cancha de bocha. Mande a data, o horário e quantas pessoas que a gente separa tudo pra vocês.",
};
export type Config = typeof CONFIG_PADRAO;
export type ChaveConfig = keyof Config;

export const lerConfig = cache(async (): Promise<Config> => {
  const linhas = await db.select().from(schema.configuracoes);
  const cfg = { ...CONFIG_PADRAO };
  for (const l of linhas) if (l.chave in cfg) cfg[l.chave as ChaveConfig] = l.valor;
  return cfg;
});
