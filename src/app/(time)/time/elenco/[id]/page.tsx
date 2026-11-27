import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, TrendingUp, TrendingDown } from "lucide-react";
import { Avatar, Escudo, ResultadoBadge, Secao, Stat, Vazio } from "@/components/ui";
import { baseEstatisticas, mapas, temporadas } from "@/lib/queries";
import { conquistas, duplas, estatisticasJogadores, quemJogou, resultado, type StatJogador } from "@/lib/stats";
import { ano, dataBR, dataCurta, idade, POSICAO_NOME } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PerfilJogador({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [m, geral, anos] = await Promise.all([mapas(), baseEstatisticas(null), temporadas()]);
  const j = m.jogadores.get(id);
  if (!j) notFound();

  const carreira = estatisticasJogadores(geral.partidas, geral.eventos, geral.participacoes).get(id);
  const porTemporada: { ano: number; s: StatJogador }[] = [];
  for (const a of anos) {
    const ps = geral.partidas.filter((p) => ano(p.dataHora) === a);
    const s = estatisticasJogadores(ps, geral.eventos, geral.participacoes).get(id);
    if (s) porTemporada.push({ ano: a, s });
  }

  const parceiros = duplas(geral.eventos, 50)
    .filter((d) => d.autorId === id || d.assistenteId === id)
    .slice(0, 4);

  const jogou = quemJogou(geral.partidas, geral.eventos, geral.participacoes);
  const meusJogos = geral.partidas
    .filter((p) => jogou.get(p.id)?.has(id))
    .reverse()
    .slice(0, 8)
    .map((p) => ({
      p,
      gols: geral.eventos.filter((e) => e.partidaId === p.id && e.tipo === "gol" && e.jogadorId === id && !e.golContra).length,
      assist: geral.eventos.filter((e) => e.partidaId === p.id && e.tipo === "gol" && e.assistenteId === id).length,
    }));

  const nome = (jid: number) => {
    const x = m.jogadores.get(jid);
    return x ? x.apelido || x.nome : "?";
  };
  const id_ = idade(j.nascimento);
  const s = carreira;
  const diff = s && s.aproveitamentoSem != null ? Math.round((s.aproveitamentoCom - s.aproveitamentoSem) * 10) / 10 : null;

  return (
    <div className="space-y-8">
      <section className="card faixa relative overflow-hidden p-5 md:p-8">
        <span className="pointer-events-none absolute -right-4 -top-10 font-display text-[12rem] font-extrabold leading-none text-white/[0.04]">
          {j.numero ?? ""}
        </span>
        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <Avatar fotoId={j.fotoId} nome={j.nome} numero={j.numero} size={112} />
          <div>
            <div className="eyebrow">
              {j.posicao ? POSICAO_NOME[j.posicao] : "Atleta"}
              {j.numero != null && ` · Camisa ${j.numero}`}
              {!j.ativo && " · Ex-atleta"}
            </div>
            <h1 className="mt-1 text-4xl font-extrabold md:text-5xl">{j.apelido || j.nome}</h1>
            {j.apelido && <p className="text-sm text-muted">{j.nome}</p>}
            <p className="mt-2 text-sm text-muted">
              {id_ != null && `${id_} anos`}
              {id_ != null && j.desde && " · "}
              {j.desde && `No clube desde ${dataBR(j.desde)}`}
            </p>
          </div>
        </div>
      </section>

      {!s ? (
        <Vazio>Ainda sem jogos registrados.</Vazio>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            <Stat label="Jogos" valor={s.jogos} sub={`${s.presenca}% de presença`} />
            <Stat label="Gols" valor={s.gols} sub={`${s.golsPorJogo} por jogo`} destaque />
            <Stat label="Assistências" valor={s.assistencias} sub={`${s.participacoes} participações`} />
            <Stat label="Craque do jogo" valor={s.mvp} sub="vezes" />
            <Stat label="Aproveitamento" valor={`${s.aproveitamentoCom}%`} sub={`${s.v}V · ${s.e}E · ${s.d}D`} />
            <Stat label="Cartões" valor={<span><span className="text-gold">{s.amarelos}</span> / <span className="text-loss">{s.vermelhos}</span></span>} sub="amarelos / vermelhos" />
          </div>

          {diff != null && s.jogos >= 3 && (
            <div className="card flex items-center gap-4 p-4">
              {diff >= 0 ? <TrendingUp className="size-8 shrink-0 text-win" /> : <TrendingDown className="size-8 shrink-0 text-loss" />}
              <p className="text-sm">
                Com {j.apelido || j.nome.split(" ")[0]} em campo o time tem <b>{s.aproveitamentoCom}%</b> de aproveitamento; sem ele,{" "}
                <b>{s.aproveitamentoSem}%</b>.{" "}
                <span className={diff >= 0 ? "text-win" : "text-loss"}>
                  ({diff >= 0 ? "+" : ""}
                  {diff} pontos percentuais)
                </span>
              </p>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Secao titulo="Por temporada">
              <div className="card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs uppercase text-muted">
                    <tr className="border-b border-line">
                      {["Ano", "J", "G", "A", "MVP", "Aprov.", "🟨", "🟥"].map((h) => (
                        <th key={h} className="p-3 text-left font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {porTemporada.map(({ ano: a, s: t }) => (
                      <tr key={a} className="border-b border-line/50">
                        <td className="p-3 font-semibold">{a}</td>
                        <td className="p-3">{t.jogos}</td>
                        <td className="p-3 font-semibold text-gold">{t.gols}</td>
                        <td className="p-3">{t.assistencias}</td>
                        <td className="p-3">{t.mvp}</td>
                        <td className="p-3">{t.aproveitamentoCom}%</td>
                        <td className="p-3">{t.amarelos}</td>
                        <td className="p-3">{t.vermelhos}</td>
                      </tr>
                    ))}
                    <tr className="font-bold">
                      <td className="p-3">Total</td>
                      <td className="p-3">{s.jogos}</td>
                      <td className="p-3 text-gold">{s.gols}</td>
                      <td className="p-3">{s.assistencias}</td>
                      <td className="p-3">{s.mvp}</td>
                      <td className="p-3">{s.aproveitamentoCom}%</td>
                      <td className="p-3">{s.amarelos}</td>
                      <td className="p-3">{s.vermelhos}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Secao>

            <div className="space-y-6">
              {conquistas(s).length > 0 && (
                <Secao titulo="Conquistas">
                  <div className="grid grid-cols-2 gap-2">
                    {conquistas(s).map((c) => (
                      <div key={c.titulo} className="card flex items-center gap-3 p-3">
                        <Award className="size-6 shrink-0 text-gold" />
                        <div>
                          <div className="text-sm font-bold">{c.titulo}</div>
                          <div className="text-xs text-muted">{c.detalhe}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Secao>
              )}
              {parceiros.length > 0 && (
                <Secao titulo="Parcerias">
                  <div className="card divide-y divide-line">
                    {parceiros.map((d) => (
                      <div key={`${d.assistenteId}-${d.autorId}`} className="flex items-center justify-between p-3 text-sm">
                        <span>
                          {d.assistenteId === id ? (
                            <>Deu <b>{d.gols}</b> para <Link href={`/time/elenco/${d.autorId}`} className="font-semibold text-gold hover:underline">{nome(d.autorId)}</Link></>
                          ) : (
                            <>Recebeu <b>{d.gols}</b> de <Link href={`/time/elenco/${d.assistenteId}`} className="font-semibold text-gold hover:underline">{nome(d.assistenteId)}</Link></>
                          )}
                        </span>
                        <span className="text-xs text-muted">gols</span>
                      </div>
                    ))}
                  </div>
                </Secao>
              )}
            </div>
          </div>

          <Secao titulo="Últimos jogos">
            <div className="card divide-y divide-line">
              {meusJogos.map(({ p, gols, assist }) => {
                const adv = m.adversarios.get(p.adversarioId);
                return (
                  <Link key={p.id} href={`/time/jogos/${p.id}`} className="flex items-center gap-3 p-3 text-sm hover:bg-surface-2">
                    <ResultadoBadge r={resultado(p)} size="sm" />
                    <span className="w-24 shrink-0 text-xs capitalize text-muted">{dataCurta(p.dataHora)}</span>
                    <Escudo imagemId={adv?.escudoId} nome={adv?.nome ?? "?"} size={24} />
                    <span className="min-w-0 flex-1 truncate">{adv?.nome}</span>
                    <span className="font-mono text-xs">{p.golsPro}×{p.golsContra}</span>
                    <span className="w-16 text-right text-xs">
                      {gols > 0 && <span className="text-gold">{"⚽".repeat(Math.min(gols, 4))}</span>}
                      {assist > 0 && <span className="ml-1 text-muted">+{assist}A</span>}
                    </span>
                  </Link>
                );
              })}
            </div>
          </Secao>
        </>
      )}
    </div>
  );
}
