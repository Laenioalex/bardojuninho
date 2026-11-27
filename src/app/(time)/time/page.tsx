import Link from "next/link";
import { MapPin, Trophy, Target, Handshake, Star, CalendarCheck, Flame, ArrowRight } from "lucide-react";
import { Avatar, Escudo, Forma, Secao, Stat, Vazio } from "@/components/ui";
import { PartidaCard, Placar } from "@/components/partida-card";
import { Contagem } from "@/components/contagem";
import { lerConfig } from "@/lib/config";
import { baseEstatisticas, listarPartidas, mapas, proximaPartida } from "@/lib/queries";
import { estatisticasJogadores, proximosMarcos, ranking, resumoTime } from "@/lib/stats";
import { agoraLocal, ano, dataCurta, hora, MANDO_NOME, minutosAte } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const temporada = ano(agoraLocal());
  const [cfg, proxima, base, baseGeral, m, ultimos, agenda] = await Promise.all([
    lerConfig(),
    proximaPartida(),
    baseEstatisticas(temporada),
    baseEstatisticas(null),
    mapas(),
    listarPartidas({ status: "finalizada", limite: 4 }),
    listarPartidas({ status: "agendada", ordem: "asc", limite: 4 }),
  ]);

  const time = resumoTime(base.partidas);
  const stats = estatisticasJogadores(base.partidas, base.eventos, base.participacoes);
  const statsGerais = estatisticasJogadores(baseGeral.partidas, baseGeral.eventos, baseGeral.participacoes);
  const ultimo = ultimos[0];

  // confronto direto com o próximo adversário
  const h2h = proxima ? resumoTime(baseGeral.partidas.filter((p) => p.adversarioId === proxima.adversario.id)) : null;

  const destaques = [
    { titulo: "Artilheiro", icone: Target, r: ranking(stats, "gols", 1)[0], un: "gols" },
    { titulo: "Garçom", icone: Handshake, r: ranking(stats, "assistencias", 1)[0], un: "assist." },
    { titulo: "Craque do jogo", icone: Star, r: ranking(stats, "mvp", 1)[0], un: "vezes" },
    { titulo: "Mais presente", icone: CalendarCheck, r: ranking(stats, "jogos", 1)[0], un: "jogos" },
  ];

  const marcos = [...statsGerais.values()]
    .flatMap((s) => proximosMarcos(s).map((mc) => ({ ...mc, jogadorId: s.jogadorId })))
    .filter((mc) => m.jogadores.get(mc.jogadorId)?.ativo)
    .slice(0, 4);

  return (
    <div className="space-y-10">
      {/* Próximo jogo */}
      {proxima ? (
        <section className="card faixa overflow-hidden p-5 md:p-8">
          <div className="eyebrow">Próximo jogo · {MANDO_NOME[proxima.partida.mando]}</div>
          <div className="mt-4 grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <div className="flex items-center gap-4">
                <Escudo nosso nome={cfg.nome_clube} size={64} />
                <span className="font-display text-2xl font-bold text-muted">VS</span>
                <Escudo imagemId={proxima.adversario.escudoId} nome={proxima.adversario.nome} size={64} />
              </div>
              <h1 className="mt-4 text-3xl font-extrabold md:text-5xl">{proxima.adversario.nome}</h1>
              <p className="mt-1 text-sm text-muted">
                <span className="font-semibold capitalize text-text">{dataCurta(proxima.partida.dataHora)}</span> às{" "}
                {hora(proxima.partida.dataHora)}
                {proxima.competicao && ` · ${proxima.competicao.nome}`}
              </p>
              {proxima.local && (
                <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                  <MapPin className="size-4" />
                  {proxima.local.mapsUrl ? (
                    <a href={proxima.local.mapsUrl} target="_blank" rel="noreferrer" className="underline decoration-gold/50 underline-offset-2 hover:text-text">
                      {proxima.local.nome}
                    </a>
                  ) : (
                    proxima.local.nome
                  )}
                </p>
              )}
              {h2h && h2h.jogos > 0 && (
                <p className="mt-3 text-xs text-muted">
                  Retrospecto: <b className="text-win">{h2h.v}V</b> · <b>{h2h.e}E</b> · <b className="text-loss">{h2h.d}D</b> em {h2h.jogos} jogos
                </p>
              )}
            </div>
            <div className="flex flex-col items-start gap-3 md:items-end">
              <Contagem minutosIniciais={minutosAte(proxima.partida.dataHora)} />
              <Link href={`/time/jogos/${proxima.partida.id}`} className="btn-ghost text-xs">
                Detalhes do jogo <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="card faixa flex items-center gap-5 p-6 md:p-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/escudo.webp" alt="" className="size-20 rounded-full object-contain md:size-28" />
          <div>
            <div className="eyebrow">{cfg.slogan}</div>
            <h1 className="mt-1 text-4xl font-extrabold md:text-5xl">{cfg.nome_clube}</h1>
            <p className="mt-1 text-sm text-muted">Nenhum jogo agendado no momento.</p>
          </div>
        </section>
      )}

      {/* Último resultado + temporada */}
      <div className="grid gap-4 lg:grid-cols-[1.1fr_2fr]">
        {ultimo ? (
          <Link href={`/time/jogos/${ultimo.partida.id}`} className="card p-5 transition-colors hover:border-muted">
            <div className="eyebrow">Último resultado</div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Escudo nosso={ultimo.partida.mando !== "fora"} imagemId={ultimo.partida.mando === "fora" ? ultimo.adversario.escudoId : undefined} nome={ultimo.partida.mando === "fora" ? ultimo.adversario.nome : cfg.nome_clube} size={52} />
              <Placar golsPro={ultimo.partida.golsPro ?? 0} golsContra={ultimo.partida.golsContra ?? 0} mando={ultimo.partida.mando} grande />
              <Escudo nosso={ultimo.partida.mando === "fora"} imagemId={ultimo.partida.mando !== "fora" ? ultimo.adversario.escudoId : undefined} nome={ultimo.partida.mando !== "fora" ? ultimo.adversario.nome : cfg.nome_clube} size={52} />
            </div>
            <p className="mt-3 text-center text-sm text-muted">
              vs <b className="text-text">{ultimo.adversario.nome}</b> · <span className="capitalize">{dataCurta(ultimo.partida.dataHora)}</span>
            </p>
          </Link>
        ) : (
          <Vazio>Os resultados aparecem aqui depois do primeiro jogo.</Vazio>
        )}

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={`Temporada ${temporada}`} valor={time.jogos} sub="jogos" />
          <Stat label="Aproveitamento" valor={`${time.aproveitamento}%`} sub={`${time.v}V · ${time.e}E · ${time.d}D`} destaque />
          <Stat label="Gols" valor={time.gp} sub={`${time.mediaGp} por jogo · ${time.gc} sofridos`} />
          <div className="card p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Últimos jogos</div>
            <div className="mt-3"><Forma forma={time.forma} /></div>
            {time.sequenciaAtual && time.sequenciaAtual.n >= 2 && (
              <div className="mt-2 flex items-center gap-1 text-xs text-gold">
                <Flame className="size-3.5" />
                {time.sequenciaAtual.n} {{ V: "vitórias", E: "empates", D: "derrotas" }[time.sequenciaAtual.r]} seguidas
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Destaques */}
      <Secao titulo={`Destaques de ${temporada}`} acao={<Link href="/time/estatisticas" className="text-sm text-gold hover:underline">Ver números</Link>}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {destaques.map(({ titulo, icone: Icone, r, un }) => {
            const j = r ? m.jogadores.get(r.jogadorId) : null;
            return (
              <div key={titulo} className="card p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <Icone className="size-3.5 text-gold" /> {titulo}
                </div>
                {j && r ? (
                  <Link href={`/time/elenco/${j.id}`} className="mt-3 flex items-center gap-3">
                    <Avatar fotoId={j.fotoId} nome={j.nome} numero={j.numero} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{j.apelido || j.nome}</div>
                      <div className="text-sm text-gold"><b className="font-display text-xl">{r.valor}</b> {un}</div>
                    </div>
                  </Link>
                ) : (
                  <div className="mt-3 text-sm text-muted">—</div>
                )}
              </div>
            );
          })}
        </div>
      </Secao>

      {marcos.length > 0 && (
        <Secao titulo="Marcos à vista">
          <div className="grid gap-3 md:grid-cols-2">
            {marcos.map((mc) => {
              const j = m.jogadores.get(mc.jogadorId)!;
              return (
                <Link key={`${mc.jogadorId}-${mc.tipo}`} href={`/time/elenco/${j.id}`} className="card flex items-center gap-3 p-4 hover:border-muted">
                  <Trophy className="size-6 shrink-0 text-gold" />
                  <p className="text-sm">
                    <b>{j.apelido || j.nome}</b> está a <b className="text-gold">{mc.faltam}</b>{" "}
                    {mc.tipo === "gols" ? (mc.faltam === 1 ? "gol" : "gols") : mc.tipo === "jogos" ? (mc.faltam === 1 ? "jogo" : "jogos") : mc.faltam === 1 ? "assistência" : "assistências"}{" "}
                    de completar <b>{mc.marco} {mc.tipo === "assistencias" ? "assistências" : mc.tipo}</b> pelo clube.
                  </p>
                </Link>
              );
            })}
          </div>
        </Secao>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <Secao titulo="Agenda" acao={<Link href="/time/jogos" className="text-sm text-gold hover:underline">Calendário</Link>}>
          <div className="space-y-3">
            {agenda.length ? agenda.map((i) => <PartidaCard key={i.partida.id} item={i} nomeClube={cfg.nome_curto} />) : <Vazio>Sem jogos agendados.</Vazio>}
          </div>
        </Secao>
        <Secao titulo="Resultados" acao={<Link href="/time/jogos?aba=resultados" className="text-sm text-gold hover:underline">Todos</Link>}>
          <div className="space-y-3">
            {ultimos.length ? ultimos.map((i) => <PartidaCard key={i.partida.id} item={i} nomeClube={cfg.nome_curto} />) : <Vazio>Nenhum resultado ainda.</Vazio>}
          </div>
        </Secao>
      </div>
    </div>
  );
}
