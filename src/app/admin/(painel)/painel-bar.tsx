import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { Clock, ExternalLink, Images, Plus, UtensilsCrossed } from "lucide-react";
import { db, schema } from "@/lib/db";
import { lerConfig } from "@/lib/config";
import { estadoAgora, lerHorarios, temHorarios } from "@/lib/bar";
import { agoraLocal } from "@/lib/format";
import { Stat } from "@/components/ui";
import { alternarItem } from "./bar/actions";

/** Resumo do bar no painel: para o administrador do bar (completo) e para o admin geral (compacto). */
export async function PainelBar({ compacto = false }: { compacto?: boolean }) {
  const [cfg, itens, [{ cats }], [{ fotos }]] = await Promise.all([
    lerConfig(),
    db.select().from(schema.cardapioItens).orderBy(asc(schema.cardapioItens.nome)),
    db.select({ cats: sql<number>`COUNT(*)` }).from(schema.cardapioCategorias),
    db.select({ fotos: sql<number>`COUNT(*)` }).from(schema.galeria),
  ]);
  const horarios = lerHorarios(cfg.bar_horarios);
  const estado = estadoAgora(horarios, agoraLocal());
  const acabou = itens.filter((i) => !i.disponivel);
  const semPreco = itens.filter((i) => i.precoCentavos == null).length;

  // o que ainda falta configurar
  const pendencias = [
    !temHorarios(horarios) && { texto: "Cadastre o horário de funcionamento", href: "/admin/bar" },
    itens.length === 0 && { texto: "Cadastre os itens e preços do cardápio", href: "/admin/bar/cardapio/novo" },
    Number(fotos) === 0 && { texto: "Coloque fotos do bar na galeria", href: "/admin/bar/galeria" },
    !cfg.bar_whatsapp && { texto: "Informe o WhatsApp do bar", href: "/admin/bar" },
  ].filter((x): x is { texto: string; href: string } => !!x);

  if (compacto)
    return (
      <Link href="/admin/bar/cardapio" className="card flex flex-wrap items-center gap-x-8 gap-y-3 p-4 hover:border-muted">
        <span className="flex items-center gap-2 font-semibold"><UtensilsCrossed className="size-5 text-gold" /> Bar</span>
        <span className={`text-sm ${estado.aberto ? "text-win" : "text-muted"}`}>{estado.texto}</span>
        <span className="text-sm text-muted">{itens.length} itens no cardápio{acabou.length ? ` · ${acabou.length} em falta` : ""}</span>
        {pendencias.length > 0 && <span className="text-sm text-gold">{pendencias.length} pendência(s)</span>}
      </Link>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Administração do bar</div>
          <h1 className="text-3xl font-extrabold">{cfg.bar_nome}</h1>
          <p className={`mt-1 text-sm ${estado.aberto ? "text-win" : "text-muted"}`}>● {estado.texto}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/bar/cardapio/novo" className="btn-primary"><Plus className="size-4" /> Novo item</Link>
          <Link href="/" target="_blank" className="btn-ghost"><ExternalLink className="size-4" /> Ver site</Link>
        </div>
      </div>

      {pendencias.length > 0 && (
        <section className="card border-gold/40 bg-gold/5 p-4">
          <h2 className="mb-2 font-semibold text-gold">Para o site ficar completo</h2>
          <ul className="space-y-1.5">
            {pendencias.map((p) => (
              <li key={p.texto}>
                <Link href={p.href} className="flex items-center justify-between rounded-lg bg-bg/40 px-3 py-2 text-sm hover:bg-bg/70">
                  {p.texto} <span className="text-gold">Resolver →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Itens no cardápio" valor={itens.length} sub={`em ${cats} categorias`} />
        <Stat label="Em falta hoje" valor={<span className={acabou.length ? "text-loss" : ""}>{acabou.length}</span>} sub="marcados como “acabou”" />
        <Stat label="Sem preço" valor={semPreco} sub="aparecem como “Consulte”" />
        <Stat label="Fotos na galeria" valor={Number(fotos)} />
      </div>

      {acabou.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-1 font-semibold">Em falta hoje</h2>
          <p className="mb-3 text-xs text-muted">Chegou de novo? Toque em “Voltou” para mostrar no site.</p>
          <ul className="divide-y divide-line">
            {acabou.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>{i.nome}</span>
                <form action={alternarItem.bind(null, i.id, "disponivel")}>
                  <button className="btn-ghost px-3 py-1 text-xs">Voltou</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { href: "/admin/bar/cardapio", icone: UtensilsCrossed, titulo: "Cardápio", texto: "Itens, preços, fotos e destaques" },
          { href: "/admin/bar", icone: Clock, titulo: "Informações e horários", texto: "Horário, endereço, WhatsApp e textos" },
          { href: "/admin/bar/galeria", icone: Images, titulo: "Galeria", texto: "Fotos do ambiente e da galera" },
        ].map(({ href, icone: Icone, titulo, texto }) => (
          <Link key={href} href={href} className="card p-4 hover:border-gold/50">
            <Icone className="size-6 text-gold" />
            <div className="mt-2 font-semibold">{titulo}</div>
            <div className="text-xs text-muted">{texto}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
