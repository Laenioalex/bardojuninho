import Link from "next/link";
import { asc } from "drizzle-orm";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Star } from "lucide-react";
import { db, schema } from "@/lib/db";
import { reais } from "@/lib/financeiro";
import { Campo, Enviar, FormAcao } from "@/components/admin/form-acao";
import { BotaoExcluir } from "@/components/admin/botao-excluir";
import { Vazio } from "@/components/ui";
import { alternarCategoria, alternarItem, excluirCategoria, moverCategoria, moverItem, salvarCategoria } from "../actions";

export default async function CardapioAdmin() {
  const [cats, itens] = await Promise.all([
    db.select().from(schema.cardapioCategorias).orderBy(asc(schema.cardapioCategorias.ordem), asc(schema.cardapioCategorias.nome)),
    db.select().from(schema.cardapioItens).orderBy(asc(schema.cardapioItens.ordem), asc(schema.cardapioItens.nome)),
  ]);

  const icone = "btn-ghost size-8 p-0";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted">{itens.length} itens em {cats.length} categorias · toque no item para editar</p>
        {cats.length > 0 && (
          <Link href="/admin/bar/cardapio/novo" className="btn-primary"><Plus className="size-4" /> Novo item</Link>
        )}
      </div>

      <FormAcao action={salvarCategoria} limparAoSalvar className="card grid gap-3 p-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
        <Campo label="Nova categoria"><input name="nome" required maxLength={80} placeholder="Ex.: Lanches, Porções, Bebidas" /></Campo>
        <Campo label="Descrição (opcional)"><input name="descricao" maxLength={200} placeholder="Ex.: Acompanham batata frita" /></Campo>
        <Enviar>Criar categoria</Enviar>
      </FormAcao>

      {cats.length === 0 && <Vazio>Crie a primeira categoria (ex.: “Lanches”) e depois adicione os itens.</Vazio>}

      {cats.map((c, ci) => {
        const doCat = itens.filter((i) => i.categoriaId === c.id);
        return (
          <section key={c.id} className={`card ${c.ativa ? "" : "opacity-60"}`}>
            <header className="flex flex-wrap items-center gap-2 border-b border-line p-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold uppercase">
                  {c.nome} {!c.ativa && <span className="chip ml-1 align-middle text-[10px]">oculta no site</span>}
                </h2>
                {c.descricao && <p className="text-xs text-muted">{c.descricao}</p>}
              </div>
              <form action={moverCategoria.bind(null, c.id, "cima")}><button className={icone} disabled={ci === 0} aria-label={`Subir ${c.nome}`}><ArrowUp className="size-4" /></button></form>
              <form action={moverCategoria.bind(null, c.id, "baixo")}><button className={icone} disabled={ci === cats.length - 1} aria-label={`Descer ${c.nome}`}><ArrowDown className="size-4" /></button></form>
              <form action={alternarCategoria.bind(null, c.id)}>
                <button className={icone} aria-label={c.ativa ? `Ocultar ${c.nome} do site` : `Mostrar ${c.nome} no site`} title={c.ativa ? "Ocultar do site" : "Mostrar no site"}>
                  {c.ativa ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                </button>
              </form>
              {doCat.length === 0 && <BotaoExcluir acao={excluirCategoria.bind(null, c.id)} pergunta={`Excluir a categoria ${c.nome}?`} rotulo="" />}
            </header>
            {doCat.length === 0 ? (
              <p className="p-4 text-sm text-muted">
                Nenhum item. <Link href={`/admin/bar/cardapio/novo?categoria=${c.id}`} className="text-gold hover:underline">Adicionar</Link>
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {doCat.map((i, ii) => (
                  <li key={i.id} className={`flex items-center gap-2 p-2.5 ${i.disponivel ? "" : "opacity-60"}`}>
                    {i.fotoId ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/img/${i.fotoId}`} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-surface-2 text-lg">🍽️</span>
                    )}
                    <Link href={`/admin/bar/cardapio/${i.id}`} className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">
                        {i.nome} {!i.disponivel && <span className="chip ml-1 py-0 text-[10px] text-loss">indisponível</span>}
                      </div>
                      <div className="text-xs text-gold">{i.precoCentavos != null ? reais(i.precoCentavos) : "Consulte"}</div>
                    </Link>
                    <form action={alternarItem.bind(null, i.id, "destaque")}>
                      <button className={icone} aria-label={i.destaque ? `Tirar ${i.nome} dos destaques` : `Destacar ${i.nome}`} title="Destaque na página inicial">
                        <Star className={`size-4 ${i.destaque ? "fill-gold text-gold" : ""}`} />
                      </button>
                    </form>
                    <form action={alternarItem.bind(null, i.id, "disponivel")}>
                      <button className={`btn-ghost px-2 py-1 text-[11px] ${i.disponivel ? "" : "border-loss/50 text-loss"}`} title="Disponível hoje?">
                        {i.disponivel ? "Tem" : "Acabou"}
                      </button>
                    </form>
                    <div className="hidden flex-col sm:flex">
                      <form action={moverItem.bind(null, i.id, "cima")}><button className="px-1 text-muted hover:text-text disabled:opacity-30" disabled={ii === 0} aria-label={`Subir ${i.nome}`}><ArrowUp className="size-3.5" /></button></form>
                      <form action={moverItem.bind(null, i.id, "baixo")}><button className="px-1 text-muted hover:text-text disabled:opacity-30" disabled={ii === doCat.length - 1} aria-label={`Descer ${i.nome}`}><ArrowDown className="size-3.5" /></button></form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
