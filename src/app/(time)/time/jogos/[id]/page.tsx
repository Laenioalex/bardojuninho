import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { MapPin, Calendar, Trophy, Flag, Star, Navigation } from "lucide-react";
import { Avatar, Escudo, ResultadoBadge, Secao } from "@/components/ui";
import { Placar } from "@/components/partida-card";
import { db, schema } from "@/lib/db";
import { lerConfig } from "@/lib/config";
import { baseEstatisticas, buscarPartida, mapas } from "@/lib/queries";
import { dataCurta, hora, MANDO_NOME, POSICAO_NOME } from "@/lib/format";
import { resultado, resumoTime } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function PartidaPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const p = await buscarPartida(id);
  if (!p) notFound();

  const [cfg, m, evs, parts, geral] = await Promise.all([
    lerConfig(),
    mapas(),
    db.select().from(schema.eventos).where(eq(schema.eventos.partidaId, id)).orderBy(asc(schema.eventos.minuto), asc(schema.eventos.id)),
    db.select().from(schema.participacoes).where(eq(schema.participacoes.partidaId, id)),
    baseEstatisticas(null),
  ]);

  const finalizada = p.status === "finalizada" && p.golsPro != null && p.golsContra != null;
  const nomeJ = (jid: number | null) => {
    const j = jid ? m.jogadores.get(jid) : null;
    return j ? j.apelido || j.nome : "—";
  };
  const gols = evs.filter((e) => e.tipo === "gol");
  const cartoes = evs.filter((e) => e.tipo !== "gol");
  const jogaram = new Set([
    ...parts.filter((x) => x.jogou).map((x) => x.jogadorId),
    ...evs.flatMap((e) => [e.jogadorId, e.assistenteId]).filter((x): x is number => !!x),
  ]);
  const elenco = [...jogaram].map((jid) => m.jogadores.get(jid)).filter((j) => !!j);
  const confirmados = parts
    .filter((x) => x.resposta === "confirmado")
    .map((x) => m.jogadores.get(x.jogadorId))
    .filter((j) => !!j);
  const h2h = resumoTime(geral.partidas.filter((x) => x.adversarioId === p.adversarioId));
  const minuto = (n: number | null) => (n ? `${n}'` : "");

  const nos = <Escudo nosso nome={cfg.nome_clube} size={72} />;
  const eles = <Escudo imagemId={p.adversario.escudoId} nome={p.adversario.nome} size={72} />;
  const [esq, dir, nomeEsq, nomeDir] =
    p.mando === "fora" ? [eles, nos, p.adversario.nome, cfg.nome_curto] : [nos, eles, cfg.nome_curto, p.adversario.nome];
  const listaPessoas = finalizada ? elenco : confirmados;

  return (
    <div className="space-y-8">
      <section className="card faixa p-5 md:p-8">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted">
          {p.competicao && (
            <span className="chip">
              <Trophy className="size-3.5" /> {p.competicao.nome}
            </span>
          )}
          <span className="chip">
            <Flag className="size-3.5" /> {MANDO_NOME[p.mando]}
          </span>
          {p.status === "cancelada" && <span className="chip border-loss/40 text-loss">Cancelado</span>}
          {finalizada && <ResultadoBadge r={resultado({ golsPro: p.golsPro!, golsContra: p.golsContra! })} size="sm" />}
        </div>
        <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex flex-col items-center gap-2 text-center">
            {esq}
            <span className="font-display text-lg font-bold uppercase md:text-2xl">{nomeEsq}</span>
          </div>
          <div className="text-center">
            {finalizada ? (
              <Placar golsPro={p.golsPro!} golsContra={p.golsContra!} mando={p.mando} grande />
            ) : (
              <span className="font-display text-4xl font-bold text-muted">{hora(p.dataHora)}</span>
            )}
          </div>
          <div className="flex flex-col items-center gap-2 text-center">
            {dir}
            <span className="font-display text-lg font-bold uppercase md:text-2xl">{nomeDir}</span>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted">
          <span className="flex items-center gap-1.5 capitalize">
            <Calendar className="size-4" /> {dataCurta(p.dataHora)} · {hora(p.dataHora)}
          </span>
          {p.local && (
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4" /> {p.local.nome}
              {p.local.bairro && `, ${p.local.bairro}`}
              {p.local.mapsUrl && (
                <a href={p.local.mapsUrl} target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-1 text-gold hover:underline">
                  <Navigation className="size-3.5" /> Mapa
                </a>
              )}
            </span>
          )}
          {p.arbitro && <span>Árbitro: {p.arbitro}</span>}
        </div>
      </section>

      {p.resumo && (
        <section className="card p-5">
          <div className="eyebrow mb-2">Crônica</div>
          <p className="whitespace-pre-line leading-relaxed text-text/90">{p.resumo}</p>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {finalizada && (
          <Secao titulo="Súmula">
            <div className="card divide-y divide-line">
              {gols.length === 0 && cartoes.length === 0 && <p className="p-4 text-sm text-muted">Sem eventos registrados.</p>}
              {gols.map((g) => (
                <div key={g.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                  <span className="w-8 text-right font-mono text-xs text-muted">{minuto(g.minuto)}</span>
                  <span aria-hidden>⚽</span>
                  <span className="font-semibold">{g.golContra ? "Gol contra (adversário)" : nomeJ(g.jogadorId)}</span>
                  {g.penalti && <span className="chip py-0">pênalti</span>}
                  {g.assistenteId && <span className="text-muted">assist. {nomeJ(g.assistenteId)}</span>}
                </div>
              ))}
              {cartoes.map((c) => (
                <div key={c.id} className="flex items-center gap-3 p-3 text-sm">
                  <span className="w-8 text-right font-mono text-xs text-muted">{minuto(c.minuto)}</span>
                  <span className={`inline-block h-4 w-3 rounded-sm ${c.tipo === "amarelo" ? "bg-gold" : "bg-loss"}`} />
                  <span>{nomeJ(c.jogadorId)}</span>
                </div>
              ))}
              {p.melhorEmCampoId && (
                <div className="flex items-center gap-3 bg-gold/5 p-3 text-sm">
                  <Star className="ml-5 size-4 text-gold" />
                  <span>
                    Melhor em campo: <b className="text-gold">{nomeJ(p.melhorEmCampoId)}</b>
                  </span>
                </div>
              )}
            </div>
          </Secao>
        )}

        {listaPessoas.length > 0 && (
          <Secao titulo={finalizada ? "Quem jogou" : "Confirmados"}>
            <div className="card grid grid-cols-2 gap-1 p-2">
              {listaPessoas.map((j) => (
                <Link key={j.id} href={`/time/elenco/${j.id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-surface-2">
                  <Avatar fotoId={j.fotoId} nome={j.nome} numero={j.numero} size={34} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{j.apelido || j.nome}</div>
                    <div className="text-xs text-muted">{j.posicao ? POSICAO_NOME[j.posicao] : ""}</div>
                  </div>
                </Link>
              ))}
            </div>
          </Secao>
        )}
      </div>

      <Secao
        titulo={`Retrospecto contra ${p.adversario.nome}`}
        acao={
          <Link href={`/time/adversarios/${p.adversarioId}`} className="text-sm text-gold hover:underline">
            Ver confronto
          </Link>
        }
      >
        <div className="card grid grid-cols-4 divide-x divide-line text-center">
          {(
            [
              ["Jogos", h2h.jogos, ""],
              ["Vitórias", h2h.v, "text-win"],
              ["Empates", h2h.e, ""],
              ["Derrotas", h2h.d, "text-loss"],
            ] as const
          ).map(([l, v, c]) => (
            <div key={l} className="p-4">
              <div className={`font-display text-3xl font-bold ${c}`}>{v}</div>
              <div className="text-xs text-muted">{l}</div>
            </div>
          ))}
        </div>
      </Secao>
    </div>
  );
}
