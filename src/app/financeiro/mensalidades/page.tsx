import { randomUUID } from "node:crypto";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { brl, financeDashboard } from "../../../lib/finance";
import { monthlyDashboard } from "../../../lib/monthly-finance";
import { monthlyForm } from "./actions";

function Operation({ kind }: { kind: string }) {
  return <><input type="hidden" name="id" value={randomUUID()} /><input type="hidden" name="operation" value={kind} /></>;
}

export default async function MonthlyPage({ searchParams }: { searchParams: Promise<{ salvo?: string; erro?: string }> }) {
  const requestHeaders = await headers();
  const view = await monthlyDashboard(requestHeaders);
  if (!view) notFound();
  const finance = await financeDashboard(requestHeaders);
  if (!finance) notFound();
  const { salvo,erro } = await searchParams;
  const treasury = view.actor.permissions.includes("treasury");
  return (
    <main className="container identity-page">
      <Link href="/financeiro">Financeiro</Link>
      <h1>Mensalidades e conferências</h1>
      {salvo === "1" && <p role="status">Operação concluída. Na geração, títulos existentes são preservados.</p>}
      {erro === "1" && <p role="alert">Não foi possível concluir. Confira os campos, a vigência e os vínculos.</p>}
      {treasury && (
        <>
          <details><summary>Configurar regra de mensalidade</summary>
            <form className="identity-form" action={monthlyForm}>
              <Operation kind="rule" />
              <label>Categoria de vínculo<select name="membership" defaultValue="" required>
                <option value="">Selecione</option>{view.types.map((item)=><option key={item.id} value={item.id}>{item.label}</option>)}
              </select></label>
              <label>Categoria da receita<select name="category" defaultValue="" required>
                <option value="">Selecione</option>{view.categories.map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}
              </select></label>
              <label>Valor em reais<input name="amount" inputMode="decimal" pattern="[0-9]+(,[0-9]{1,2})?" required /></label>
              <label>Primeiro mês de vigência<input name="month" type="month" required /></label>
              <label>Dia do vencimento (1 a 28)<input name="due_day" type="number" min={1} max={28} required /></label>
              <label>Vínculo que cobre somente parte do mês<select name="partial" defaultValue="" required>
                <option value="">Selecione a política aprovada</option>
                <option value="full">Cobrar o valor integral</option><option value="skip">Tratar manualmente</option>
              </select></label>
              <p>Uma nova versão vale a partir do mês informado e preserva os títulos já emitidos.</p>
              <button className="action">Registrar regra</button>
            </form>
          </details>
          <details><summary>Gerar títulos do mês</summary>
            <form className="identity-form" action={monthlyForm}>
              <Operation kind="generate" />
              <label>Categoria de vínculo<select name="membership" defaultValue="" required>
                <option value="">Selecione</option>{view.types.map((item)=><option key={item.id} value={item.id}>{item.label}</option>)}
              </select></label>
              <label>Mês de referência<input name="month" type="month" required /></label>
              <p>A geração usa a regra vigente e os vínculos cadastrados. O caixa muda somente quando houver baixa.</p>
              <button className="action">Gerar cobranças do mês</button>
            </form>
          </details>
        </>
      )}
      <h2>Regras registradas</h2>
      {view.rules.length === 0 && <p>Nenhuma regra de mensalidade configurada.</p>}
      <ul>{view.rules.map((rule)=><li key={rule.id}>
        {rule.label} · {brl(rule.amount_cents)} · vigência {rule.month.split("-").reverse().join("/")} · dia {rule.due_day}
        {" · "}{rule.partial_policy === "full" ? "parcial com valor integral" : "parcial tratado manualmente"}
      </li>)}</ul>
      <h2>Conferência de caixa e extrato</h2>
      {treasury && (
        <form className="identity-form" action={monthlyForm}>
          <Operation kind="reconcile" />
          <label>Conta<select name="account" defaultValue="" required>
            <option value="">Selecione</option>{finance.accounts.map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
          <label>Conferir até<input name="date" type="date" required /></label>
          <label>Saldo conferido em reais<input name="observed" inputMode="decimal" pattern="-?[0-9]+(,[0-9]{1,2})?" required /></label>
          <label>Referência do extrato ou da contagem<input name="reason" maxLength={500} required /></label>
          <button className="action">Registrar conferência</button>
        </form>
      )}
      {view.conferences.length === 0 && <p>Nenhuma conferência registrada.</p>}
      <ul className="match-list">{view.conferences.map((item)=><li key={item.id}>
        <strong>{item.name} · até {item.day.split("-").reverse().join("/")}</strong>
        <span>Sistema {brl(item.expected)} · conferido {brl(item.observed)} · diferença {brl(item.difference)}</span>
        <span>{item.reason}{item.changed ? " · Há lançamentos posteriores com efeito neste período. Faça uma nova conferência." : ""}</span>
      </li>)}</ul>
    </main>
  );
}
