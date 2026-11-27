import "server-only";
import { cache } from "react";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const { cardapioCategorias: cats, cardapioItens: itens, galeria } = schema;

/** Cardápio público: só categorias ativas, com seus itens em ordem. */
export const cardapioPublico = cache(async () => {
  const [cs, is] = await Promise.all([
    db.select().from(cats).where(eq(cats.ativa, true)).orderBy(asc(cats.ordem), asc(cats.nome)),
    db.select().from(itens).orderBy(asc(itens.ordem), asc(itens.nome)),
  ]);
  // categorias sem itens também aparecem ("consulte as opções")
  return cs.map((c) => ({ ...c, itens: is.filter((i) => i.categoriaId === c.id) }));
});

export const destaquesCardapio = cache(async () => {
  const cs = await cardapioPublico();
  return cs.flatMap((c) => c.itens.filter((i) => i.destaque && i.disponivel).map((i) => ({ ...i, categoria: c.nome })));
});

export const fotosGaleria = cache(() => db.select().from(galeria).orderBy(asc(galeria.ordem), asc(galeria.id)));

/** Endereço completo numa linha. */
export function enderecoCompleto(cfg: { bar_endereco: string; bar_bairro: string; bar_cidade: string }) {
  return [cfg.bar_endereco, cfg.bar_bairro, cfg.bar_cidade].filter(Boolean).join(" – ");
}
