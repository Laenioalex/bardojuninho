import { MessageCircle } from "lucide-react";
import { lerConfig } from "@/lib/config";
import { cardapioPublico } from "@/lib/queries-bar";
import { reais } from "@/lib/financeiro";
import { linkWhatsapp } from "@/lib/format";
import { emojiCategoria, slugCategoria as slug } from "@/lib/bar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cardápio" };

export default async function Cardapio() {
  const [cfg, cats] = await Promise.all([lerConfig(), cardapioPublico()]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="subir text-center">
        <div className="eyebrow">{cfg.bar_nome}</div>
        <h1 className="text-5xl font-extrabold md:text-6xl">Cardápio</h1>
        <p className="mt-2 text-muted">Preços podem mudar sem aviso. Na dúvida, chama no WhatsApp!</p>
      </div>

      {cats.length === 0 ? (
        <div className="card mt-10 p-10 text-center">
          <div className="text-5xl">🍔</div>
          <p className="mt-3 text-muted">O cardápio está sendo preparado. Enquanto isso, chama a gente no WhatsApp!</p>
        </div>
      ) : (
        <>
          {/* atalhos por categoria (gruda no topo ao rolar) */}
          <nav className="sticky top-16 z-30 -mx-4 mt-8 overflow-x-auto border-b border-line bg-bg/85 px-4 py-3 backdrop-blur">
            <div className="flex w-max gap-2">
              {cats.map((c) => (
                <a key={c.id} href={`#${slug(c.nome)}`} className="chip whitespace-nowrap px-3.5 py-1.5 text-sm hover:border-gold hover:text-gold">
                  <span aria-hidden>{emojiCategoria(c.nome)}</span> {c.nome}
                </a>
              ))}
            </div>
          </nav>

          <div className="mt-8 space-y-12">
            {cats.map((c) => (
              <section key={c.id} id={slug(c.nome)} className="scroll-mt-32">
                <h2 className="revelar text-3xl font-extrabold">
                  <span aria-hidden className="mr-2">{emojiCategoria(c.nome)}</span>
                  {c.nome}
                  {c.descricao && <span className="mt-1 block font-sans text-sm font-normal normal-case tracking-normal text-muted">{c.descricao}</span>}
                </h2>
                {c.itens.length === 0 && (
                  <div className="revelar card faixa mt-4 flex flex-wrap items-center justify-between gap-3 p-5">
                    <p className="text-sm text-text/85">
                      Temos <b>{c.nome.toLowerCase()}</b>! Pergunte as opções e os preços do dia.
                    </p>
                    {cfg.bar_whatsapp && (
                      <a
                        href={linkWhatsapp(cfg.bar_whatsapp, `Oi, Juninho! Quais as opções de ${c.nome.toLowerCase()} hoje?`)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn bg-win px-4 py-2 text-sm text-black hover:bg-win/90"
                      >
                        <MessageCircle className="size-4" /> Perguntar no WhatsApp
                      </a>
                    )}
                  </div>
                )}
                <div className={`grid gap-3 md:grid-cols-2 ${c.itens.length ? "mt-4" : ""}`}>
                  {c.itens.map((i) => (
                    <article key={i.id} className={`revelar card flex gap-4 p-3 transition-colors hover:border-gold/40 ${i.disponivel ? "" : "opacity-50"}`}>
                      {i.fotoId ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/img/${i.fotoId}`} alt={i.nome} loading="lazy" className="size-24 shrink-0 rounded-xl object-cover" />
                      ) : null}
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-semibold">
                            {i.nome}
                            {i.destaque && <span className="ml-2 align-middle text-xs text-gold">★ destaque</span>}
                          </h3>
                          <span className="shrink-0 font-display text-xl font-bold text-gold">{i.precoCentavos != null ? reais(i.precoCentavos) : "Consulte"}</span>
                        </div>
                        {i.descricao && <p className="mt-0.5 text-sm text-muted">{i.descricao}</p>}
                        <div className="mt-auto flex items-center justify-between pt-2">
                          {!i.disponivel ? (
                            <span className="chip border-loss/40 py-0.5 text-loss">Indisponível hoje</span>
                          ) : (
                            <span />
                          )}
                          {i.disponivel && cfg.bar_whatsapp && (
                            <a
                              href={linkWhatsapp(cfg.bar_whatsapp, `Oi, Juninho! Quero pedir: ${i.nome}`)}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-xs font-semibold text-win hover:underline"
                            >
                              <MessageCircle className="size-3.5" /> Pedir
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
