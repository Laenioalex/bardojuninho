import Link from "next/link";
import { and, eq, lt, sql } from "drizzle-orm";
import { AlertTriangle, CalendarPlus, UserPlus, ClipboardList, Cake, Ban } from "lucide-react";
import { db, schema } from "@/lib/db";
import { lerConfig } from "@/lib/config";
import { baseEstatisticas, proximaPartida, todosJogadores } from "@/lib/queries";
import { disciplina, resumoTime } from "@/lib/stats";
import { agoraLocal, ano, dataCurta, hora, idade, mes } from "@/lib/format";
import { Escudo, Stat } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { devedores, reais, resumoMes, saldoAte } from "@/lib/financeiro";
import { Wallet } from "lucide-react";
import { PainelBar } from "./painel-bar";

export const metadata = { title: "Painel" };

export default async function Painel() {
  const eu = await exigirAdmin();
  if (eu.papel === "bar") return <PainelBar />; // administrador do bar: só o bar
  const agora = agoraLocal();
  const temporada = ano(agora);
  const [cfg, proxima, base, js, semSumula] = await Promise.all([
    lerConfig(),
    proximaPartida(),
    baseEstatisticas(temporada),
    todosJogadores(),
    db
      .select({ id: schema.partidas.id, dataHora: schema.partidas.dataHora, adversario: schema.adversarios.nome })
      .from(schema.partidas)
      .innerJoin(schema.adversarios, eq(schema.adversarios.id, schema.partidas.adversarioId))
      .where(and(eq(schema.partidas.status, "agendada"), lt(schema.partidas.dataHora, agoraLocal(-120))))
      .orderBy(schema.partidas.dataHora),
  ]);

  const respostas = proxima
    ? await db
        .select({ resposta: schema.participacoes.resposta, n: sql<number>`count(*)` })
        .from(schema.participacoes)
        .where(and(eq(schema.participacoes.partidaId, proxima.partida.id), eq(schema.participacoes.convocado, true)))
        .groupBy(schema.participacoes.resposta)
    : [];
  const cont = (r: string) => Number(respostas.find((x) => x.resposta === r)?.n ?? 0);
  const convocados = cont("confirmado") + cont("recusou") + cont("pendente");

  const time = resumoTime(base.partidas);
  const disc = disciplina(base.partidas, base.eventos, Number(cfg.limite_amarelos) || 3);
  const nome = (id: number) => {
    const j = js.find((x) => x.id === id);
    return j ? j.apelido || j.nome : "?";
  };
  // financeiro (só administradores)
  const fin =
    eu.papel === "admin"
      ? await (async () => {
          const [ls, ms] = await Promise.all([db.select().from(schema.lancamentos), db.select().from(schema.mensalidades)]);
          const venc = Number(cfg.dia_vencimento) || 10;
          return {
            saldo: saldoAte(ls, agora.slice(0, 10)),
            mes: resumoMes(ms.filter((x) => x.competencia === agora.slice(0, 7)), agora, venc),
            devendo: devedores(ms, agora, venc),
          };
        })()
      : null;

  const ativos = js.filter((j) => j.ativo);
  const aniversariantes = ativos.filter((j) => j.nascimento && mes(j.nascimento) === mes(agora));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Temporada {temporada}</div>
          <h1 className="text-3xl font-extrabold">Painel</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/partidas/nova" className="btn-primary"><CalendarPlus className="size-4" /> Nova partida</Link>
          <Link href="/admin/jogadores/novo" className="btn-ghost"><UserPlus className="size-4" /> Jogador</Link>
        </div>
      </div>

      {semSumula.length > 0 && (
        <section className="card border-gold/40 bg-gold/5 p-4">
          <div className="mb-2 flex items-center gap-2 font-semibold text-gold">
            <AlertTriangle className="size-5" /> {semSumula.length === 1 ? "1 jogo aguardando súmula" : `${semSumula.length} jogos aguardando súmula`}
          </div>
          <ul className="space-y-1.5">
            {semSumula.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/partidas/${p.id}?aba=sumula`} className="flex items-center justify-between rounded-lg bg-bg/40 px-3 py-2 text-sm hover:bg-bg/70">
                  <span><span className="capitalize text-muted">{dataCurta(p.dataHora)}</span> · vs <b>{p.adversario}</b></span>
                  <span className="flex items-center gap-1 text-gold"><ClipboardList className="size-4" /> Lançar</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {proxima ? (
        <section className="card faixa p-5">
          <div className="eyebrow">Próximo jogo</div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Escudo imagemId={proxima.adversario.escudoId} nome={proxima.adversario.nome} size={52} />
              <div>
                <div className="font-display text-2xl font-bold uppercase">{proxima.adversario.nome}</div>
                <div className="text-sm capitalize text-muted">{dataCurta(proxima.partida.dataHora)} · {hora(proxima.partida.dataHora)}{proxima.local && ` · ${proxima.local.nome}`}</div>
              </div>
            </div>
            <div className="flex items-center gap-4 text-center">
              <div><div className="font-display text-3xl font-bold text-win">{cont("confirmado")}</div><div className="text-[10px] uppercase text-muted">confirmados</div></div>
              <div><div className="font-display text-3xl font-bold text-loss">{cont("recusou")}</div><div className="text-[10px] uppercase text-muted">não vão</div></div>
              <div><div className="font-display text-3xl font-bold text-muted">{cont("pendente")}</div><div className="text-[10px] uppercase text-muted">sem resposta</div></div>
            </div>
            <Link href={`/admin/partidas/${proxima.partida.id}?aba=convocacao`} className="btn-gold">
              {convocados ? "Ver convocação" : "Convocar jogadores"}
            </Link>
          </div>
        </section>
      ) : (
        <section className="card p-5 text-sm text-muted">
          Nenhum jogo agendado. <Link href="/admin/partidas/nova" className="text-gold hover:underline">Agendar agora</Link>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Jogos na temporada" valor={time.jogos} sub={`${time.v}V · ${time.e}E · ${time.d}D`} />
        <Stat label="Aproveitamento" valor={`${time.aproveitamento}%`} destaque />
        <Stat label="Saldo" valor={time.saldo > 0 ? `+${time.saldo}` : time.saldo} sub={`${time.gp} pró · ${time.gc} contra`} />
        <Stat label="Elenco ativo" valor={ativos.length} sub={`${js.length - ativos.length} inativos`} />
      </div>

      {eu.papel === "admin" && <PainelBar compacto />}

      {fin && (
        <Link href="/admin/financeiro/mensalidades" className="card flex flex-wrap items-center gap-x-8 gap-y-3 p-4 hover:border-muted">
          <span className="flex items-center gap-2 font-semibold"><Wallet className="size-5 text-gold" /> Financeiro</span>
          <span className="text-sm text-muted">Caixa: <b className={fin.saldo < 0 ? "text-loss" : "text-text"}>{reais(fin.saldo)}</b></span>
          <span className="text-sm text-muted">
            Mensalidades do mês: <b className="text-win">{fin.mes.pagas}</b> pagas, <b className="text-text">{fin.mes.abertas + fin.mes.atrasadas}</b> pendentes
          </span>
          <span className="text-sm text-muted">
            Devendo: <b className={fin.devendo.length ? "text-loss" : "text-text"}>{fin.devendo.length} atleta(s)</b>
            {fin.devendo.length > 0 && ` · ${reais(fin.devendo.reduce((s, d) => s + d.total, 0))}`}
          </span>
        </Link>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Ban className="size-4 text-loss" /> Disciplina</h2>
          {disc.suspensos.length === 0 && disc.pendurados.length === 0 ? (
            <p className="text-sm text-muted">Ninguém suspenso ou pendurado.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {disc.suspensos.map((s) => <li key={s.jogadorId}><span className="text-loss">Suspenso</span> · <b>{nome(s.jogadorId)}</b> <span className="text-muted">({s.motivo})</span></li>)}
              {disc.pendurados.map((id) => <li key={id}><span className="text-gold">Pendurado</span> · <b>{nome(id)}</b> <span className="text-muted">(a 1 amarelo da suspensão)</span></li>)}
            </ul>
          )}
        </section>
        <section className="card p-4">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold"><Cake className="size-4 text-gold" /> Aniversariantes do mês</h2>
          {aniversariantes.length === 0 ? (
            <p className="text-sm text-muted">Nenhum este mês{ativos.some((j) => j.nascimento) ? "." : " (cadastre as datas de nascimento)."}</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {aniversariantes
                .sort((a, b) => a.nascimento!.slice(8).localeCompare(b.nascimento!.slice(8)))
                .map((j) => (
                  <li key={j.id}>
                    <b>{j.apelido || j.nome}</b> · dia {j.nascimento!.slice(8, 10)} <span className="text-muted">({(idade(j.nascimento) ?? 0) + (Number(j.nascimento!.slice(8, 10)) >= Number(agora.slice(8, 10)) ? 1 : 0)} anos)</span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
