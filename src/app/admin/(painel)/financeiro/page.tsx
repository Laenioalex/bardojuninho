import { desc } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { db, schema } from "@/lib/db";
import { CATEGORIAS_ENTRADA, CATEGORIAS_SAIDA } from "@/lib/db/schema";
import { todosJogadores } from "@/lib/queries";
import { caixaPorMes, competenciaAnterior, competenciaDe, nomeCompetencia, reais, resumoCaixa, saldoAte } from "@/lib/financeiro";
import { agoraLocal, dataBR, dataCurta } from "@/lib/format";
import { Stat, Vazio } from "@/components/ui";
import { CaixaPorMes } from "@/components/graficos";
import { Campo, Enviar, FormAcao } from "@/components/admin/form-acao";
import { SeletorMes, mesDe } from "@/components/admin/seletor-mes";
import { excluirLancamento, salvarLancamento } from "./actions";

export default async function Caixa({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const mes = mesDe((await searchParams).mes);
  const hoje = agoraLocal().slice(0, 10);
  const [todos, js] = await Promise.all([
    db.select().from(schema.lancamentos).orderBy(desc(schema.lancamentos.data), desc(schema.lancamentos.id)),
    todosJogadores(),
  ]);

  const doMes = todos.filter((l) => competenciaDe(l.data) === mes);
  const r = resumoCaixa(doMes);
  const saldoAtual = saldoAte(todos, hoje);
  const saldoFimMes = saldoAte(todos, `${mes}-31`);
  const ultimos6 = Array.from({ length: 6 }, (_, i) => competenciaAnterior(mes, 5 - i));
  const porMes = new Map(caixaPorMes(todos).map((m) => [m.competencia, m]));
  const grafico = ultimos6.map((c) => ({ mes: nomeCompetencia(c).slice(0, 3), entradas: porMes.get(c)?.entradas ?? 0, saidas: porMes.get(c)?.saidas ?? 0 }));
  const nomeJ = new Map(js.map((j) => [j.id, j.apelido || j.nome]));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Saldo em caixa hoje" valor={<span className={saldoAtual < 0 ? "text-loss" : "text-gold"}>{reais(saldoAtual)}</span>} destaque />
        <Stat label={`Entradas ${nomeCompetencia(mes)}`} valor={<span className="text-win">{reais(r.entradas)}</span>} />
        <Stat label={`Saídas ${nomeCompetencia(mes)}`} valor={<span className="text-loss">{reais(r.saidas)}</span>} />
        <Stat label="Resultado do mês" valor={reais(r.saldo, true)} sub={`saldo no fim do mês: ${reais(saldoFimMes)}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <section className="card p-4">
          <h2 className="mb-3 font-display text-lg font-bold uppercase">Novo lançamento</h2>
          <FormAcao action={salvarLancamento} limparAoSalvar className="grid gap-3 sm:grid-cols-2">
            <Campo label="Categoria *" className="sm:col-span-2">
              <select name="categoria" required defaultValue="">
                <option value="" disabled>Selecione…</option>
                <optgroup label="➕ Entradas">
                  {CATEGORIAS_ENTRADA.map((c) => <option key={c} value={`entrada|${c}`}>{c}</option>)}
                </optgroup>
                <optgroup label="➖ Saídas">
                  {CATEGORIAS_SAIDA.map((c) => <option key={c} value={`saida|${c}`}>{c}</option>)}
                </optgroup>
              </select>
            </Campo>
            <Campo label="Valor (R$) *"><input name="valor" inputMode="decimal" required placeholder="120,00" /></Campo>
            <Campo label="Data *"><input name="data" type="date" required defaultValue={hoje} /></Campo>
            <Campo label="Descrição" className="sm:col-span-2"><input name="descricao" maxLength={200} placeholder="Ex.: Juiz do jogo contra o Botequim" /></Campo>
            <Campo label="Jogador (opcional)" className="sm:col-span-2">
              <select name="jogadorId" defaultValue="">
                <option value="">—</option>
                {js.filter((j) => j.ativo).map((j) => <option key={j.id} value={j.id}>{j.apelido || j.nome}</option>)}
              </select>
            </Campo>
            <div className="sm:col-span-2"><Enviar>Registrar</Enviar></div>
          </FormAcao>
          <p className="mt-3 text-xs text-muted">
            Mensalidades pagas entram aqui sozinhas pela aba “Mensalidades”. Para começar, lance o dinheiro que já existe como “Saldo inicial”.
          </p>
        </section>

        <section className="card p-4">
          <h2 className="mb-1 font-display text-lg font-bold uppercase">Últimos 6 meses</h2>
          <CaixaPorMes dados={grafico} />
          {r.porCategoria.length > 0 && (
            <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
              {r.porCategoria.map((c) => (
                <div key={c.categoria} className="flex justify-between">
                  <span className="text-muted">{c.categoria}</span>
                  <span className={c.tipo === "entrada" ? "text-win" : "text-loss"}>{c.tipo === "entrada" ? "+" : "−"} {reais(c.total)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Lançamentos</h2>
          <SeletorMes mes={mes} base="/admin/financeiro" />
        </div>
        {doMes.length === 0 ? (
          <Vazio>Nenhum lançamento em {nomeCompetencia(mes)}.</Vazio>
        ) : (
          <div className="card divide-y divide-line">
            {doMes.map((l) => (
              <div key={l.id} className="flex items-center gap-3 p-3 text-sm">
                <span className="w-20 shrink-0 text-xs capitalize text-muted" title={dataBR(l.data)}>{dataCurta(l.data)}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{l.descricao || l.categoria}</div>
                  <div className="truncate text-xs text-muted">
                    {l.categoria}
                    {l.jogadorId && nomeJ.get(l.jogadorId) && ` · ${nomeJ.get(l.jogadorId)}`}
                  </div>
                </div>
                <span className={`shrink-0 font-semibold tabular-nums ${l.tipo === "entrada" ? "text-win" : "text-loss"}`}>
                  {l.tipo === "entrada" ? "+" : "−"} {reais(l.valorCentavos)}
                </span>
                <form action={excluirLancamento.bind(null, l.id)}>
                  <button className="btn-ghost px-2 py-1.5" aria-label={`Excluir lançamento ${l.descricao || l.categoria}`} title={l.categoria === "Mensalidade" ? "Excluir também desfaz o pagamento da mensalidade" : "Excluir"}>
                    <Trash2 className="size-3.5 text-loss" />
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
