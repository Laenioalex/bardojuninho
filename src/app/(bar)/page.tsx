import Link from "next/link";
import { ArrowRight, Clock, MapPin, MessageCircle, Navigation, PartyPopper, UtensilsCrossed } from "lucide-react";
import { lerConfig } from "@/lib/config";
import { cardapioPublico, destaquesCardapio, enderecoCompleto, fotosGaleria } from "@/lib/queries-bar";
import { listarPartidas, proximaPartida } from "@/lib/queries";
import { emojiCategoria, estadoAgora, lerHorarios, resumoHorarios, slugCategoria, temHorarios } from "@/lib/bar";
import { reais } from "@/lib/financeiro";
import { agoraLocal, dataCurta, hora, linkWhatsapp } from "@/lib/format";
import { Escudo } from "@/components/ui";
import { Placar } from "@/components/partida-card";

export const dynamic = "force-dynamic";

const ATRACOES = [
  { emoji: "🍢", titulo: "Espetinho e espetipão", texto: "Espetinho saindo quentinho e o espetipão pra matar a fome.", href: "/cardapio" },
  { emoji: "🍔", titulo: "Hambúrguer", texto: "Hambúrguer caprichado, feito na hora.", href: "/cardapio" },
  { emoji: "🍟", titulo: "Porções e janta", texto: "Porção pra dividir com a turma e janta pra quem chega com fome.", href: "/cardapio" },
  { emoji: "🍺", titulo: "Bebidas geladas", texto: "Cerveja trincando de gelada, refrigerante e muito mais.", href: "/cardapio" },
  { emoji: "🎱", titulo: "Mesa de sinuca", texto: "Chama a turma pra uma partida — quem perde paga a próxima.", href: null },
  { emoji: "🥌", titulo: "Bocha de carpete", texto: "Cancha de bocha de carpete pra jogar com os amigos.", href: null },
  { emoji: "🎉", titulo: "Reservas para a turma", texto: "Aniversário ou encontro dos amigos: reserve mesa, sinuca ou bocha.", href: "/reservas" },
  { emoji: "⚽", titulo: "Time de futebol", texto: "O Bar do Juninho FC: jogos, resultados e a resenha pós-jogo.", href: "/time" },
];

export default async function InicioBar() {
  const agora = agoraLocal();
  const [cfg, destaques, fotos, proxima, [ultimo], categorias] = await Promise.all([
    lerConfig(),
    destaquesCardapio(),
    fotosGaleria(),
    proximaPartida(),
    listarPartidas({ status: "finalizada", limite: 1 }),
    cardapioPublico(),
  ]);
  const horarios = lerHorarios(cfg.bar_horarios);
  const estado = estadoAgora(horarios, agora);
  const endereco = enderecoCompleto(cfg);
  const rotaMaps = cfg.bar_maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;
  const mapaEmbed = `https://www.google.com/maps?q=${encodeURIComponent(endereco)}&output=embed`;
  const zap = cfg.bar_whatsapp ? linkWhatsapp(cfg.bar_whatsapp, "Oi, Juninho! Vim pelo site 😄") : null;
  const letreiro = destaques.length
    ? destaques.map((d) => d.nome)
    : [...categorias.map((c) => c.nome), "Cerveja gelada", "Sinuca", "Bocha de carpete", "Reservas", "Futebol"];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 select-none text-4xl md:text-6xl">
          <span className="flutuar absolute left-[6%] top-[18%] hidden sm:block" style={{ ["--giro" as string]: "-12deg" }}>🍔</span>
          <span className="flutuar absolute right-[4%] top-[3%] sm:right-[8%] sm:top-[12%]" style={{ animationDelay: "1.2s", ["--giro" as string]: "10deg" }}>🍺</span>
          <span className="flutuar absolute bottom-[4%] left-[2%] hidden md:block" style={{ animationDelay: "2.1s" }}>🎱</span>
          <span className="flutuar absolute bottom-[10%] right-[14%]" style={{ animationDelay: "0.6s", ["--giro" as string]: "8deg" }}>⚽</span>
          <span className="flutuar absolute right-[30%] top-[6%] hidden lg:block" style={{ animationDelay: "3s" }}>🍢</span>
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-[1.2fr_1fr] md:py-20">
          <div className="subir">
            <span className={`chip mb-5 border-transparent text-sm ${estado.aberto ? "bg-win/15 text-win" : "bg-surface-2 text-muted"}`}>
              <span className={`size-2.5 rounded-full ${estado.aberto ? "pulso bg-win" : "bg-muted"}`} />
              {estado.texto}
            </span>
            <h1 className="text-6xl font-extrabold leading-[0.9] md:text-8xl">
              <span className="texto-brilho">{cfg.bar_nome}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-text/85 md:text-xl">{cfg.bar_slogan}</p>
            <p className="mt-3 flex items-center gap-2 text-sm text-muted">
              <MapPin className="size-4 text-gold" /> {endereco}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/cardapio" className="btn-primary px-5 py-3 text-base">
                <UtensilsCrossed className="size-5" /> Ver cardápio
              </Link>
              {zap && (
                <a href={zap} target="_blank" rel="noreferrer" className="btn bg-win px-5 py-3 text-base text-black hover:bg-win/90">
                  <MessageCircle className="size-5" /> Chamar no WhatsApp
                </a>
              )}
              <a href={rotaMaps} target="_blank" rel="noreferrer" className="btn-ghost px-5 py-3 text-base">
                <Navigation className="size-5" /> Como chegar
              </a>
            </div>
          </div>
          <div className="subir relative mx-auto" style={{ animationDelay: "0.15s" }}>
            <div className="absolute inset-6 rounded-full bg-brand/30 blur-3xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/escudo.webp" alt={`Mascote do ${cfg.bar_nome}`} className="balanco relative w-64 drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] md:w-96" />
          </div>
        </div>
      </section>

      {/* LETREIRO */}
      <div className="overflow-hidden border-y border-gold/30 bg-gold py-3 text-black" aria-hidden>
        <div className="letreiro flex w-max gap-8 whitespace-nowrap font-display text-2xl font-extrabold uppercase">
          {[...letreiro, ...letreiro, ...letreiro, ...letreiro].map((t, i) => (
            <span key={i} className="flex items-center gap-8">
              {t} <span className="text-brand">★</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-20 px-4 py-16">
        {/* ATRAÇÕES */}
        <section>
          <div className="revelar mb-8 text-center">
            <div className="eyebrow">O que tem no Juninho</div>
            <h2 className="mt-1 text-4xl font-extrabold md:text-5xl">Comida, bebida e diversão</h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted">{cfg.bar_sobre}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {ATRACOES.map((a) => {
              const conteudo = (
                <>
                  <span className="inline-block text-4xl transition-transform sm:text-5xl duration-300 group-hover:-rotate-12 group-hover:scale-125">{a.emoji}</span>
                  <h3 className="mt-3 text-lg font-bold sm:mt-4 sm:text-2xl">{a.titulo}</h3>
                  <p className="mt-1 text-xs text-muted sm:text-sm">{a.texto}</p>
                </>
              );
              const cls = "revelar card group block p-4 sm:p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-[0_10px_40px_-10px_rgba(247,181,0,0.35)]";
              const href = a.href;
              return href ? (
                <Link key={a.titulo} href={href} className={cls}>{conteudo}</Link>
              ) : (
                <div key={a.titulo} className={cls}>{conteudo}</div>
              );
            })}
          </div>
        </section>

        {/* CATEGORIAS DO CARDÁPIO (logo abaixo do que é feito) */}
        {categorias.length > 0 && (
          <section>
            <div className="revelar mb-6 flex items-end justify-between gap-4">
              <div>
                <div className="eyebrow">Saindo da cozinha</div>
                <h2 className="mt-1 text-4xl font-extrabold">Do nosso cardápio</h2>
              </div>
              <Link href="/cardapio" className="flex items-center gap-1 text-sm font-semibold text-gold hover:underline">
                Ver cardápio <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {categorias.map((c, i) => (
                <Link
                  key={c.id}
                  href={`/cardapio#${slugCategoria(c.nome)}`}
                  className="revelar card group flex flex-col items-center gap-2 p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:border-gold/60 hover:bg-gold/5"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <span className="text-5xl transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6">{emojiCategoria(c.nome)}</span>
                  <span className="font-display text-xl font-bold uppercase">{c.nome}</span>
                  <span className="text-[11px] text-muted">{c.itens.length ? `${c.itens.length} opções` : "pergunte as opções"}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* DESTAQUES DO CARDÁPIO */}
        {destaques.length > 0 && (
          <section>
            <div className="revelar mb-6 flex items-end justify-between gap-4">
              <div>
                <div className="eyebrow">Os queridinhos</div>
                <h2 className="mt-1 text-4xl font-extrabold">Destaques da casa</h2>
              </div>
              <Link href="/cardapio" className="flex items-center gap-1 text-sm font-semibold text-gold hover:underline">
                Cardápio completo <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {destaques.slice(0, 8).map((d) => (
                <article key={d.id} className="revelar card overflow-hidden transition-transform duration-300 hover:-translate-y-1">
                  {d.fotoId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/img/${d.fotoId}`} alt={d.nome} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="grid aspect-[4/3] place-items-center bg-gradient-to-br from-brand/30 to-gold/20 text-4xl sm:text-6xl">{emojiCategoria(d.categoria)}</div>
                  )}
                  <div className="p-3 sm:p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">{d.categoria}</div>
                    <h3 className="font-display text-lg font-bold uppercase leading-tight sm:text-xl">{d.nome}</h3>
                    {d.descricao && <p className="mt-1 line-clamp-2 hidden text-sm text-muted sm:block">{d.descricao}</p>}
                    <div className="mt-2 font-display text-2xl font-bold text-gold">{d.precoCentavos != null ? reais(d.precoCentavos) : "Consulte"}</div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* RESERVAS */}
        <section className="revelar card faixa relative overflow-hidden p-8 md:p-12">
          <span aria-hidden className="flutuar pointer-events-none absolute -right-4 -top-4 text-8xl opacity-30 md:text-9xl">🍻</span>
          <div className="relative max-w-2xl">
            <div className="eyebrow">Junta a turma e vem pro Juninho!</div>
            <h2 className="mt-1 text-4xl font-extrabold md:text-5xl">Reserve para comemorar com os amigos</h2>
            <p className="mt-3 text-text/85">{cfg.bar_eventos}</p>
            <Link href="/reservas" className="btn-gold mt-6 px-5 py-3 text-base">
              <PartyPopper className="size-5" /> Fazer reserva
            </Link>
          </div>
        </section>

        {/* GALERIA */}
        {fotos.length > 0 && (
          <section>
            <div className="revelar mb-6">
              <div className="eyebrow">Bastidores</div>
              <h2 className="mt-1 text-4xl font-extrabold">O clima do bar</h2>
            </div>
            <div className="columns-2 gap-3 md:columns-3 [&>*]:mb-3">
              {fotos.map((f, i) => (
                <figure key={f.id} className="revelar group relative overflow-hidden rounded-2xl border border-line" style={{ animationDelay: `${i * 60}ms` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/img/${f.imagemId}`} alt={f.legenda ?? "Foto do bar"} loading="lazy" className="w-full transition-transform duration-500 group-hover:scale-105" />
                  {f.legenda && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-sm font-semibold">{f.legenda}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* TIME */}
        <section className="revelar grid items-center gap-6 md:grid-cols-[1fr_1.3fr]">
          <div>
            <div className="eyebrow">Bar do Juninho FC</div>
            <h2 className="mt-1 text-4xl font-extrabold">O bar também tem time!</h2>
            <p className="mt-3 text-muted">Jogos, resultados, artilharia e estatísticas da rapaziada. Depois do jogo, a resenha é aqui.</p>
            <Link href="/time" className="btn-ghost mt-5">
              Ver o time <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {proxima ? (
              <Link href={`/time/jogos/${proxima.partida.id}`} className="card faixa block p-5 hover:border-gold/50">
                <div className="eyebrow">Próximo jogo</div>
                <div className="mt-3 flex items-center gap-3">
                  <Escudo nosso nome="Bar do Juninho FC" size={44} />
                  <span className="font-display font-bold text-muted">VS</span>
                  <Escudo imagemId={proxima.adversario.escudoId} nome={proxima.adversario.nome} size={44} />
                </div>
                <div className="mt-3 font-display text-xl font-bold uppercase">{proxima.adversario.nome}</div>
                <div className="text-sm capitalize text-muted">{dataCurta(proxima.partida.dataHora)} · {hora(proxima.partida.dataHora)}</div>
              </Link>
            ) : (
              <div className="card p-5 text-sm text-muted">Nenhum jogo agendado.</div>
            )}
            {ultimo && (
              <Link href={`/time/jogos/${ultimo.partida.id}`} className="card block p-5 hover:border-muted">
                <div className="eyebrow">Último resultado</div>
                <div className="mt-3">
                  <Placar golsPro={ultimo.partida.golsPro ?? 0} golsContra={ultimo.partida.golsContra ?? 0} mando={ultimo.partida.mando} />
                </div>
                <div className="mt-2 text-sm text-muted">vs <b className="text-text">{ultimo.adversario.nome}</b></div>
              </Link>
            )}
          </div>
        </section>

        {/* HORÁRIO + LOCAL */}
        <section id="local" className="revelar grid gap-4 md:grid-cols-[1fr_1.6fr]">
          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-2xl font-bold"><Clock className="size-6 text-gold" /> Horários</h2>
            {temHorarios(horarios) ? (
              <ul className="mt-4 divide-y divide-line">
                {resumoHorarios(horarios).map((l) => (
                  <li key={l.dias} className="flex justify-between py-2.5 text-sm">
                    <span className="font-semibold">{l.dias}</span>
                    <span className={l.horario === "Fechado" ? "text-muted" : "text-gold"}>{l.horario}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted">Consulte o horário pelo WhatsApp.</p>
            )}
            <h2 className="mt-8 flex items-center gap-2 text-2xl font-bold"><MapPin className="size-6 text-gold" /> Endereço</h2>
            <p className="mt-2 text-sm">{endereco}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={rotaMaps} target="_blank" rel="noreferrer" className="btn-primary"><Navigation className="size-4" /> Abrir no mapa</a>
              {zap && <a href={zap} target="_blank" rel="noreferrer" className="btn-ghost"><MessageCircle className="size-4 text-win" /> WhatsApp</a>}
            </div>
          </div>
          <div className="card min-h-72 overflow-hidden">
            <iframe
              title={`Mapa: ${cfg.bar_nome}`}
              src={mapaEmbed}
              className="size-full min-h-72 border-0 grayscale-[30%] invert-[90%] hue-rotate-180"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </section>
      </div>
    </>
  );
}
