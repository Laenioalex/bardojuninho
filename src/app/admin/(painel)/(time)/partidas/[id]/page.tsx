import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ExternalLink } from "lucide-react";
import { db, schema } from "@/lib/db";
import { lerConfig } from "@/lib/config";
import { baseEstatisticas, buscarPartida, todasCompeticoes, todosAdversarios, todosJogadores, todosLocais } from "@/lib/queries";
import { disciplina } from "@/lib/stats";
import { dataCurta, hora, minutosAte } from "@/lib/format";
import { FormPartida, TituloAdmin } from "@/components/admin/formularios";
import { BotaoExcluir } from "@/components/admin/botao-excluir";
import { SumulaEditor } from "@/components/admin/sumula-editor";
import { ConvocacaoEditor } from "@/components/admin/convocacao-editor";
import { excluirPartida } from "@/app/admin/actions";
import { Escudo } from "@/components/ui";

export const metadata = { title: "Partida" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ aba?: string; adversario?: string }> };

export default async function PartidaAdmin({ params, searchParams }: Props) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const p = await buscarPartida(id);
  if (!p) notFound();

  const [cfg, js, advs, locais, comps, evs, parts, base] = await Promise.all([
    lerConfig(),
    todosJogadores(),
    todosAdversarios(),
    todosLocais(),
    todasCompeticoes(),
    db.select().from(schema.eventos).where(eq(schema.eventos.partidaId, id)),
    db.select().from(schema.participacoes).where(eq(schema.participacoes.partidaId, id)),
    baseEstatisticas(Number(p.dataHora.slice(0, 4))),
  ]);

  const passou = minutosAte(p.dataHora) < 0;
  const padrao = p.status === "finalizada" || (passou && p.status === "agendada") ? "sumula" : "convocacao";
  const aba = ["dados", "convocacao", "sumula"].includes(sp.aba ?? "") ? sp.aba! : padrao;
  const siteUrl = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

  // jogadores suspensos para este jogo (considera só jogos anteriores)
  const anteriores = base.partidas.filter((x) => x.dataHora < p.dataHora);
  const disc = disciplina(anteriores, base.eventos, Number(cfg.limite_amarelos) || 3);
  const suspensos = new Set(disc.suspensos.map((s) => s.jogadorId));
  const pendurados = new Set(disc.pendurados);

  const info = {
    clube: cfg.nome_curto,
    adversario: p.adversario.nome,
    dataHora: p.dataHora,
    mando: p.mando,
    local: p.local?.nome ?? null,
    mapsUrl: p.local?.mapsUrl ?? null,
    competicao: p.competicao?.nome ?? null,
  };

  // na súmula, pré-marca quem jogou; se ainda não há súmula, usa os confirmados
  const jogaramIniciais = parts.some((x) => x.jogou)
    ? parts.filter((x) => x.jogou).map((x) => x.jogadorId)
    : parts.filter((x) => x.resposta === "confirmado").map((x) => x.jogadorId);

  const tab = (k: string, rotulo: string) => (
    <Link href={`/admin/partidas/${id}?aba=${k}`} className={`flex-1 rounded-lg px-3 py-2 text-center text-sm font-semibold ${aba === k ? "bg-brand text-white" : "text-muted hover:text-text"}`}>
      {rotulo}
    </Link>
  );

  return (
    <div className="space-y-6">
      <TituloAdmin titulo={`vs ${p.adversario.nome}`} voltar="/admin/partidas">
        <Link href={`/time/jogos/${id}`} target="_blank" className="btn-ghost text-xs"><ExternalLink className="size-3.5" /> Ver no site</Link>
      </TituloAdmin>
      <div className="-mt-4 flex items-center gap-3 text-sm text-muted">
        <Escudo imagemId={p.adversario.escudoId} nome={p.adversario.nome} size={28} />
        <span className="capitalize">{dataCurta(p.dataHora)} · {hora(p.dataHora)}</span>
        {p.local && <span>· {p.local.nome}</span>}
        {p.status === "finalizada" && <span className="chip border-win/40 text-win">Finalizada {p.golsPro}×{p.golsContra}</span>}
        {p.status === "cancelada" && <span className="chip border-loss/40 text-loss">Cancelada</span>}
      </div>

      <nav className="card flex gap-1 p-1">
        {tab("convocacao", "Convocação")}
        {tab("sumula", "Súmula")}
        {tab("dados", "Dados do jogo")}
      </nav>

      {aba === "dados" && (
        <>
          <FormPartida p={p} adversarios={advs} locais={locais} competicoes={comps} />
          <BotaoExcluir acao={excluirPartida.bind(null, id)} pergunta="Excluir esta partida e toda a súmula? Isso altera as estatísticas." rotulo="Excluir partida" />
        </>
      )}

      {aba === "convocacao" && (
        <ConvocacaoEditor
          partidaId={id}
          jogadores={js.map((j) => ({
            id: j.id,
            nome: j.apelido || j.nome,
            numero: j.numero,
            posicao: j.posicao,
            whatsapp: j.whatsapp,
            ativo: j.ativo,
            aviso: suspensos.has(j.id) ? "suspenso" : pendurados.has(j.id) ? "pendurado" : undefined,
          }))}
          participacoes={parts.map((x) => ({ jogadorId: x.jogadorId, convocado: x.convocado, resposta: x.resposta, token: x.token }))}
          info={info}
          siteUrl={siteUrl}
          aberta={p.status === "agendada" && !passou}
        />
      )}

      {aba === "sumula" &&
        (p.status === "cancelada" ? (
          <div className="card p-5 text-sm text-muted">Partida cancelada. Mude a situação em “Dados do jogo” para lançar a súmula.</div>
        ) : (
          <SumulaEditor
            partidaId={id}
            jogadores={js.map((j) => ({ id: j.id, nome: j.apelido || j.nome, numero: j.numero, ativo: j.ativo }))}
            inicial={{
              golsPro: p.golsPro,
              golsContra: p.golsContra,
              melhorEmCampoId: p.melhorEmCampoId,
              resumo: p.resumo,
              jogaram: jogaramIniciais,
              eventos: evs.map((e) => ({ tipo: e.tipo, jogadorId: e.jogadorId, assistenteId: e.assistenteId, minuto: e.minuto, penalti: e.penalti, golContra: e.golContra })),
            }}
            info={{ ...info, linkSite: `${siteUrl}/time/jogos/${id}` }}
          />
        ))}
    </div>
  );
}
