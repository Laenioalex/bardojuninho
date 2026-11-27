import Link from "next/link";
import { Avatar, Barra, Escudo, Secao, SeletorTemporada, Stat, Vazio, temporadaDe } from "@/components/ui";
import { EvolucaoAproveitamento, GolsPorMes } from "@/components/graficos";
import { lerConfig } from "@/lib/config";
import { baseEstatisticas, mapas, temporadas } from "@/lib/queries";
import { aproveitamento, disciplina, duplas, estatisticasJogadores, ranking, resultado, resumoPor, resumoTime, type Ranking } from "@/lib/stats";
import { dataBR, MANDO_NOME, mes, MESES_LONGOS } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Estatísticas" };

export default async function Estatisticas({ searchParams }: { searchParams: Promise<{ temporada?: string }> }) {
  const anos = await temporadas();
  const temporada = temporadaDe((await searchParams).temporada, anos);
  const [cfg, base, m] = await Promise.all([lerConfig(), baseEstatisticas(temporada), mapas()]);
  const { partidas: ps, eventos: evs, participacoes: parts } = base;

  const time = resumoTime(ps);
  const stats = estatisticasJogadores(ps, evs, parts);
  const nome = (id: number) => {
    const j = m.jogadores.get(id);
    return j ? j.apelido || j.nome : "?";
  };

  // gráficos
  const porMes = new Map<string, { mes: string; pro: number; contra: number }>();
  for (const p of ps) {
    const k = `${p.dataHora.slice(0, 7)}`;
    const atual = porMes.get(k) ?? { mes: MESES_LONGOS[mes(p.dataHora) - 1].slice(0, 3) + (temporada ? "" : `/${p.dataHora.slice(2, 4)}`), pro: 0, contra: 0 };
    atual.pro += p.golsPro;
    atual.contra += p.golsContra;
    porMes.set(k, atual);
  }
  let v = 0, e = 0;
  const evolucao = ps.map((p, i) => {
    const r = resultado(p);
    if (r === "V") v++;
    if (r === "E") e++;
    return { jogo: `${i + 1}`, aproveitamento: aproveitamento(v, e, i + 1) };
  });

  const porMando = resumoPor(ps, (p) => p.mando);
  const porLocal = resumoPor(ps, (p) => p.localId).slice(0, 6);
  const porAdv = resumoPor(ps, (p) => p.adversarioId).slice(0, 8);
  const disc = disciplina(ps, evs, Number(cfg.limite_amarelos) || 3);

  const rankings: { titulo: string; r: Ranking; un: string }[] = [
    { titulo: "Artilharia", r: ranking(stats, "gols"), un: "gols" },
    { titulo: "Assistências", r: ranking(stats, "assistencias"), un: "assist." },
    { titulo: "Participações em gol", r: ranking(stats, "participacoes"), un: "G+A" },
    { titulo: "Assiduidade", r: ranking(stats, "jogos"), un: "jogos" },
    { titulo: "Craque do jogo", r: ranking(stats, "mvp"), un: "vezes" },
    { titulo: "Cartões amarelos", r: ranking(stats, "amarelos"), un: "🟨" },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">{temporada ? `Temporada ${temporada}` : "Todas as temporadas"}</div>
          <h1 className="text-4xl font-extrabold">Números</h1>
        </div>
        <SeletorTemporada anos={anos} atual={temporada} base="/time/estatisticas" />
      </div>

      {ps.length === 0 ? (
        <Vazio>Nenhum jogo finalizado neste período.</Vazio>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <Stat label="Jogos" valor={time.jogos} sub={`${time.v}V · ${time.e}E · ${time.d}D`} />
            <Stat label="Aproveitamento" valor={`${time.aproveitamento}%`} destaque />
            <Stat label="Gols pró" valor={time.gp} sub={`${time.mediaGp} por jogo`} />
            <Stat label="Gols sofridos" valor={time.gc} sub={`${time.mediaGc} por jogo`} />
            <Stat label="Saldo" valor={time.saldo > 0 ? `+${time.saldo}` : time.saldo} />
            <Stat label="Sem sofrer gol" valor={time.semSofrer} sub="jogos" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-4">
              <h3 className="mb-2 text-sm font-bold text-muted">Gols por mês</h3>
              <GolsPorMes dados={[...porMes.values()]} />
            </div>
            <div className="card p-4">
              <h3 className="mb-2 text-sm font-bold text-muted">Evolução do aproveitamento</h3>
              <EvolucaoAproveitamento dados={evolucao} />
            </div>
          </div>

          <Secao titulo="Recordes">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Maior vitória" valor={time.maiorVitoria ? `${time.maiorVitoria.golsPro}×${time.maiorVitoria.golsContra}` : "—"} sub={time.maiorVitoria ? `vs ${m.adversarios.get(time.maiorVitoria.adversarioId)?.nome} · ${dataBR(time.maiorVitoria.dataHora)}` : undefined} />
              <Stat label="Maior derrota" valor={time.maiorDerrota ? `${time.maiorDerrota.golsPro}×${time.maiorDerrota.golsContra}` : "—"} sub={time.maiorDerrota ? `vs ${m.adversarios.get(time.maiorDerrota.adversarioId)?.nome} · ${dataBR(time.maiorDerrota.dataHora)}` : undefined} />
              <Stat label="Maior invencibilidade" valor={time.maiorInvencibilidade} sub={`jogos · atual: ${time.invencibilidadeAtual}`} />
              <Stat label="Vitórias seguidas" valor={time.maiorSequenciaVitorias} sub="maior sequência" />
            </div>
          </Secao>

          <Secao titulo="Rankings">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {rankings.map(({ titulo, r, un }) => (
                <div key={titulo} className="card p-4">
                  <h3 className="mb-3 text-sm font-bold">{titulo}</h3>
                  {r.length === 0 ? (
                    <p className="text-sm text-muted">Sem dados.</p>
                  ) : (
                    <ol className="space-y-2.5">
                      {r.slice(0, 5).map((x, i) => {
                        const j = m.jogadores.get(x.jogadorId);
                        return (
                          <li key={x.jogadorId}>
                            <Link href={`/time/elenco/${x.jogadorId}`} className="flex items-center gap-2.5 text-sm hover:text-gold">
                              <span className={`w-4 text-center font-display font-bold ${i === 0 ? "text-gold" : "text-muted"}`}>{i + 1}</span>
                              <Avatar fotoId={j?.fotoId} nome={nome(x.jogadorId)} numero={j?.numero} size={28} />
                              <span className="min-w-0 flex-1 truncate">{nome(x.jogadorId)}</span>
                              <span className="font-display text-lg font-bold">{x.valor}</span>
                              <span className="w-10 text-xs text-muted">{un}</span>
                            </Link>
                            <div className="ml-6 mt-1"><Barra valor={x.valor} max={r[0].valor} cor={i === 0 ? "bg-gold" : "bg-brand"} /></div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              ))}
            </div>
          </Secao>

          <div className="grid gap-6 lg:grid-cols-2">
            <Secao titulo="Duplas mais letais">
              <div className="card divide-y divide-line">
                {duplas(evs).length === 0 && <p className="p-4 text-sm text-muted">Registre as assistências na súmula para ver as duplas.</p>}
                {duplas(evs).map((d) => (
                  <div key={`${d.assistenteId}-${d.autorId}`} className="flex items-center justify-between p-3 text-sm">
                    <span>
                      <Link href={`/time/elenco/${d.assistenteId}`} className="font-semibold hover:text-gold">{nome(d.assistenteId)}</Link>
                      <span className="mx-2 text-muted">→</span>
                      <Link href={`/time/elenco/${d.autorId}`} className="font-semibold hover:text-gold">{nome(d.autorId)}</Link>
                    </span>
                    <span className="font-display text-lg font-bold text-gold">{d.gols}</span>
                  </div>
                ))}
              </div>
            </Secao>

            <Secao titulo="Mandante × visitante">
              <div className="card divide-y divide-line">
                {porMando.map(({ chave, resumo: r }) => (
                  <div key={chave} className="flex items-center gap-3 p-3 text-sm">
                    <span className="w-28 font-semibold">{MANDO_NOME[chave]}</span>
                    <span className="flex-1 text-muted">{r.jogos} jogos · {r.v}V {r.e}E {r.d}D · {r.gp}:{r.gc}</span>
                    <span className="font-display text-lg font-bold">{r.aproveitamento}%</span>
                  </div>
                ))}
              </div>
            </Secao>

            {porLocal.length > 0 && (
              <Secao titulo="Por campo">
                <div className="card divide-y divide-line">
                  {porLocal.map(({ chave, resumo: r }) => (
                    <div key={chave} className="flex items-center gap-3 p-3 text-sm">
                      <span className="min-w-0 flex-1 truncate font-semibold">{m.locais.get(chave)?.nome}</span>
                      <span className="text-muted">{r.jogos}j · {r.v}V {r.e}E {r.d}D</span>
                      <span className="w-14 text-right font-display text-lg font-bold">{r.aproveitamento}%</span>
                    </div>
                  ))}
                </div>
              </Secao>
            )}

            <Secao titulo="Adversários mais enfrentados">
              <div className="card divide-y divide-line">
                {porAdv.map(({ chave, resumo: r }) => {
                  const a = m.adversarios.get(chave);
                  return (
                    <Link key={chave} href={`/time/adversarios/${chave}`} className="flex items-center gap-3 p-3 text-sm hover:bg-surface-2">
                      <Escudo imagemId={a?.escudoId} nome={a?.nome ?? "?"} size={26} />
                      <span className="min-w-0 flex-1 truncate font-semibold">{a?.nome}</span>
                      <span className="text-muted">{r.v}V {r.e}E {r.d}D</span>
                      <span className="w-12 text-right font-mono text-xs">{r.gp}:{r.gc}</span>
                    </Link>
                  );
                })}
              </div>
            </Secao>
          </div>

          {(disc.suspensos.length > 0 || disc.pendurados.length > 0) && temporada && (
            <Secao titulo="Disciplina">
              <div className="flex flex-wrap gap-2">
                {disc.suspensos.map((s) => (
                  <span key={s.jogadorId} className="chip border-loss/50 text-loss">Suspenso: {nome(s.jogadorId)} ({s.motivo})</span>
                ))}
                {disc.pendurados.map((id) => (
                  <span key={id} className="chip border-gold/50 text-gold">Pendurado: {nome(id)}</span>
                ))}
              </div>
            </Secao>
          )}
        </>
      )}
    </div>
  );
}
