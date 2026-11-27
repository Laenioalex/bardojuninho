import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { Check, MessageCircle, Undo2, Ban, Users, AlertTriangle } from "lucide-react";
import { db, schema } from "@/lib/db";
import { lerConfig } from "@/lib/config";
import { todosJogadores } from "@/lib/queries";
import { devedores, nomeCompetencia, paraCentavos, reais, resumoMes, situacao, type SituacaoMensal } from "@/lib/financeiro";
import { agoraLocal, dataBR, linkWhatsapp } from "@/lib/format";
import { textoCobranca } from "@/lib/textos";
import { Avatar, Stat, Vazio } from "@/components/ui";
import { Campo, Enviar, FormAcao } from "@/components/admin/form-acao";
import { SeletorMes, mesDe } from "@/components/admin/seletor-mes";
import { alterarValorMensalidade, alternarIsencao, desfazerPagamento, excluirMensalidades, gerarMensalidades, pagarMensalidade } from "../actions";

const ROTULO: Record<SituacaoMensal, { texto: string; cls: string }> = {
  paga: { texto: "Paga", cls: "border-win/50 text-win" },
  aberta: { texto: "Em aberto", cls: "border-line text-muted" },
  atrasada: { texto: "Atrasada", cls: "border-loss/50 text-loss" },
  isenta: { texto: "Isenta", cls: "border-gold/40 text-gold" },
};

export default async function Mensalidades({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const mes = mesDe((await searchParams).mes);
  const hoje = agoraLocal();
  const [cfg, js, doMes, todas] = await Promise.all([
    lerConfig(),
    todosJogadores(),
    db.select().from(schema.mensalidades).where(eq(schema.mensalidades.competencia, mes)),
    db.select().from(schema.mensalidades).orderBy(asc(schema.mensalidades.competencia)),
  ]);
  const venc = Number(cfg.dia_vencimento) || 10;
  const mapaJ = new Map(js.map((j) => [j.id, j]));
  const r = resumoMes(doMes, hoje, venc);
  const comMensalidade = new Set(doMes.map((m) => m.jogadorId));
  const ativosSem = js.filter((j) => j.ativo && !comMensalidade.has(j.id));
  const devendo = devedores(todas, hoje, venc);
  const inativosPendentes = doMes.filter((m) => !m.pagoEm && !mapaJ.get(m.jogadorId)?.ativo).map((m) => m.id);
  const valorPadrao = paraCentavos(cfg.valor_mensalidade);

  const linhas = doMes
    .map((m) => ({ m, j: mapaJ.get(m.jogadorId), s: situacao(m, hoje, venc) }))
    .sort((a, b) => (a.j?.apelido || a.j?.nome || "").localeCompare(b.j?.apelido || b.j?.nome || ""));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SeletorMes mes={mes} base="/admin/financeiro/mensalidades" />
        <span className="text-xs text-muted">
          Valor padrão {valorPadrao != null ? reais(valorPadrao) : "—"} · vence dia {venc} ·{" "}
          <Link href="/admin/configuracoes" className="text-gold hover:underline">alterar</Link>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Recebido" valor={<span className="text-win">{reais(r.recebido)}</span>} sub={`${r.pagas} pagas`} destaque />
        <Stat label="Falta receber" valor={reais(r.pendente)} sub={`${r.atrasadas} atrasadas · ${r.abertas} no prazo`} />
        <Stat label="Previsto no mês" valor={reais(r.previsto)} sub={`${r.isentas} isentos`} />
        <Stat label="Adimplência" valor={r.pagas + r.abertas + r.atrasadas ? `${Math.round((r.pagas / (r.pagas + r.abertas + r.atrasadas)) * 100)}%` : "—"} />
      </div>

      {ativosSem.length > 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-gold/40 bg-gold/5 p-4">
          <p className="flex items-center gap-2 text-sm">
            <Users className="size-5 text-gold" />
            {doMes.length === 0
              ? `As mensalidades de ${nomeCompetencia(mes)} ainda não foram geradas (${ativosSem.length} atletas ativos).`
              : `${ativosSem.length} atleta(s) ativo(s) sem mensalidade neste mês: ${ativosSem.map((j) => j.apelido || j.nome).join(", ")}.`}
          </p>
          <form action={gerarMensalidades.bind(null, mes)}>
            <button className="btn-gold">Gerar mensalidades de {nomeCompetencia(mes)}</button>
          </form>
        </div>
      )}

      {linhas.length === 0 ? (
        <Vazio>Nenhuma mensalidade em {nomeCompetencia(mes)}.</Vazio>
      ) : (
        <section className="card divide-y divide-line">
          {linhas.map(({ m, j, s }) => (
            <div key={m.id} className="flex flex-wrap items-center gap-3 p-3">
              <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
                <Avatar fotoId={j?.fotoId} nome={j?.nome ?? "?"} numero={j?.numero} size={36} />
                <div className="min-w-0">
                  <div className="truncate font-semibold">{j?.apelido || j?.nome} {j && !j.ativo && <span className="chip ml-1 py-0 text-[10px]">inativo</span>}</div>
                  <div className="text-xs text-muted">
                    {m.isento ? "Isento" : reais(m.valorCentavos)}
                    {m.pagoEm && ` · pago em ${dataBR(m.pagoEm)}`}
                  </div>
                </div>
              </div>
              <span className={`chip ${ROTULO[s].cls}`}>{ROTULO[s].texto}</span>
              <div className="flex gap-1.5">
                {s === "paga" ? (
                  <form action={desfazerPagamento.bind(null, m.id)}>
                    <button className="btn-ghost px-3 py-1.5 text-xs" title="Desfaz o pagamento e remove a entrada do caixa"><Undo2 className="size-3.5" /> Desfazer</button>
                  </form>
                ) : (
                  <>
                    {!m.isento && (
                      <form action={pagarMensalidade.bind(null, m.id)}>
                        <button className="btn px-3 py-1.5 text-xs bg-win text-black hover:bg-win/90"><Check className="size-3.5" /> Pagou</button>
                      </form>
                    )}
                    <form action={alternarIsencao.bind(null, m.id)}>
                      <button className="btn-ghost px-3 py-1.5 text-xs" title={m.isento ? "Voltar a cobrar" : "Isentar neste mês"}><Ban className="size-3.5" /> {m.isento ? "Cobrar" : "Isentar"}</button>
                    </form>
                    {!m.isento && j && (
                      <a
                        href={linkWhatsapp(j.whatsapp, textoCobranca(j.nome.split(" ")[0], cfg.nome_curto, [nomeCompetencia(m.competencia)], reais(m.valorCentavos), cfg.chave_pix || undefined))}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-ghost px-2.5 py-1.5"
                        aria-label={`Cobrar ${j.nome} no WhatsApp`}
                      >
                        <MessageCircle className="size-4 text-win" />
                      </a>
                    )}
                  </>
                )}
              </div>
              {!m.pagoEm && !m.isento && (
                <details className="basis-full text-xs">
                  <summary className="cursor-pointer text-muted hover:text-text">Valor diferente para este jogador</summary>
                  <FormAcao action={alterarValorMensalidade.bind(null, m.id)} className="mt-2 flex max-w-xs items-end gap-2">
                    <Campo label="Valor (R$)" className="flex-1"><input name="valor" inputMode="decimal" defaultValue={(m.valorCentavos / 100).toFixed(2).replace(".", ",")} /></Campo>
                    <Enviar className="btn-ghost">Salvar</Enviar>
                  </FormAcao>
                </details>
              )}
            </div>
          ))}
        </section>
      )}

      {inativosPendentes.length > 0 && (
        <form action={excluirMensalidades.bind(null, inativosPendentes)} className="text-right">
          <button className="text-xs text-muted hover:text-loss">Remover as {inativosPendentes.length} mensalidade(s) não pagas de atletas inativos</button>
        </form>
      )}

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold"><AlertTriangle className="size-5 text-loss" /> Quem está devendo</h2>
        {devendo.length === 0 ? (
          <Vazio>Ninguém com mensalidade atrasada. 👏</Vazio>
        ) : (
          <div className="card divide-y divide-line">
            {devendo.map((d) => {
              const j = mapaJ.get(d.jogadorId);
              const meses = d.meses.map(nomeCompetencia);
              const msg = textoCobranca(j?.nome.split(" ")[0] ?? "", cfg.nome_curto, meses, reais(d.total), cfg.chave_pix || undefined);
              return (
                <div key={d.jogadorId} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{j?.apelido || j?.nome}</div>
                    <div className="truncate text-xs text-muted">{meses.join(", ")}</div>
                  </div>
                  <span className="font-semibold text-loss tabular-nums">{reais(d.total)}</span>
                  <a href={linkWhatsapp(j?.whatsapp, msg)} target="_blank" rel="noreferrer" className="btn-ghost px-3 py-1.5 text-xs">
                    <MessageCircle className="size-4 text-win" /> Cobrar
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
