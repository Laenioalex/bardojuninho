import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Navigation } from "lucide-react";
import { Escudo, Forma, Secao, Stat, Vazio } from "@/components/ui";
import { PartidaCard } from "@/components/partida-card";
import { lerConfig } from "@/lib/config";
import { baseEstatisticas, listarPartidas, mapas } from "@/lib/queries";
import { estatisticasJogadores, ranking, resumoTime } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function Confronto({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [cfg, m, base] = await Promise.all([lerConfig(), mapas(), baseEstatisticas(null)]);
  const adv = m.adversarios.get(id);
  if (!adv) notFound();
  const lista = await listarPartidas({ adversarioId: id });

  const ps = base.partidas.filter((p) => p.adversarioId === id);
  const r = resumoTime(ps);
  const stats = estatisticasJogadores(ps, base.eventos, base.participacoes);
  const carrascos = ranking(stats, "gols", 5);
  const campo = adv.localId ? m.locais.get(adv.localId) : null;

  return (
    <div className="space-y-8">
      <section className="card faixa p-5 md:p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="flex items-center gap-4">
            <Escudo nosso nome={cfg.nome_clube} size={64} />
            <span className="font-display text-xl font-bold text-muted">VS</span>
            <Escudo imagemId={adv.escudoId} nome={adv.nome} size={80} />
          </div>
          <div className="text-center sm:text-left">
            <div className="eyebrow">Confronto direto</div>
            <h1 className="text-4xl font-extrabold">{adv.nome}</h1>
            {(adv.bairro || adv.cidade) && <p className="text-sm text-muted">{[adv.bairro, adv.cidade].filter(Boolean).join(", ")}</p>}
            {campo && (
              <p className="mt-1 flex items-center justify-center gap-1 text-sm text-muted sm:justify-start">
                <MapPin className="size-4" /> Campo: {campo.nome}
                {campo.mapsUrl && (
                  <a href={campo.mapsUrl} target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-1 text-gold hover:underline">
                    <Navigation className="size-3.5" /> Mapa
                  </a>
                )}
              </p>
            )}
          </div>
        </div>
      </section>

      {r.jogos === 0 ? (
        <Vazio>Ainda não enfrentamos este time.</Vazio>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Stat label="Jogos" valor={r.jogos} />
            <Stat label="Vitórias" valor={<span className="text-win">{r.v}</span>} />
            <Stat label="Empates" valor={r.e} />
            <Stat label="Derrotas" valor={<span className="text-loss">{r.d}</span>} />
            <Stat label="Gols" valor={`${r.gp}:${r.gc}`} sub={`aproveitamento ${r.aproveitamento}%`} destaque />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
            <div className="space-y-6">
              <Secao titulo="Últimos confrontos">
                <div className="card p-4"><Forma forma={r.forma} /></div>
              </Secao>
              {carrascos.length > 0 && (
                <Secao titulo="Quem mais marcou neles">
                  <div className="card divide-y divide-line">
                    {carrascos.map((c) => {
                      const j = m.jogadores.get(c.jogadorId);
                      return (
                        <Link key={c.jogadorId} href={`/time/elenco/${c.jogadorId}`} className="flex items-center justify-between p-3 text-sm hover:bg-surface-2">
                          <span className="font-semibold">{j?.apelido || j?.nome}</span>
                          <span className="font-display text-lg font-bold text-gold">{c.valor}</span>
                        </Link>
                      );
                    })}
                  </div>
                </Secao>
              )}
            </div>
            <Secao titulo="Histórico">
              <div className="space-y-3">
                {lista.map((i) => (
                  <PartidaCard key={i.partida.id} item={i} nomeClube={cfg.nome_curto} />
                ))}
              </div>
            </Secao>
          </div>
        </>
      )}
    </div>
  );
}
