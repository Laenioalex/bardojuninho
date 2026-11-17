import { randomUUID } from "node:crypto";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { brl, financeDashboard } from "../../lib/finance";
import { financeForm } from "./actions";

function Operation({ kind }: { kind: string }) {
  return <><input type="hidden" name="id" value={randomUUID()} /><input type="hidden" name="operation" value={kind} /></>;
}

function Amount() {
  return <label>Valor em reais<input name="amount" inputMode="decimal" pattern="[0-9]+(,[0-9]{1,2})?" placeholder="0,00" required /></label>;
}

function Account({ accounts, name = "account", label = "Conta" }: {
  accounts: { id: string; name: string }[]; name?: string; label?: string;
}) {
  return <label>{label}<select name={name} defaultValue="" required>
    <option value="">Selecione</option>{accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select></label>;
}

const operations: Record<string,string> = {
  account:"Conta criada",category:"Categoria criada",title:"Título criado",approve:"Despesa aprovada",
  settle:"Baixa registrada",reverse:"Estorno registrado",transfer:"Transferência registrada",
};

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ salvo?: string; erro?: string }> }) {
  const view = await financeDashboard(await headers());
  if (!view) notFound();
  const { salvo,erro } = await searchParams;
  const treasury = view.actor.permissions.includes("treasury");
  const approver = view.actor.permissions.includes("approver");
  return (
    <main className="container identity-page">
      <Link href="/conta">Minha conta</Link>
      <h1>Financeiro</h1>
      <p><Link href="/financeiro/mensalidades">Mensalidades e conferências</Link></p>
      <p><Link href="/financeiro/prestacoes">Preparar e aprovar prestação de contas</Link></p>
      {salvo === "1" && <p role="status">Operação registrada.</p>}
      {erro === "1" && <p role="alert">Operação recusada. Confira os valores, as permissões e o saldo pendente.</p>}
      <h2>Saldos de caixa</h2>
      <p>Movimentações registradas em todas as datas.</p>
      <ul>{view.accounts.map((item) => <li key={item.id}>{item.name} · {brl(item.balance)}</li>)}</ul>
      {treasury && (
        <>
          <details><summary>Cadastrar conta</summary>
            <form className="identity-form" action={financeForm}>
              <Operation kind="account" />
              <label>Nome<input name="name" maxLength={100} required /></label>
              <label>Tipo<select name="type"><option value="cash">Caixa</option><option value="bank">Banco</option></select></label>
              <button className="action">Cadastrar conta</button>
            </form>
          </details>
          <details><summary>Cadastrar categoria</summary>
            <form className="identity-form" action={financeForm}>
              <Operation kind="category" />
              <label>Nome<input name="name" maxLength={100} required /></label>
              <label>Tipo<select name="type"><option value="receivable">A receber</option><option value="payable">A pagar</option></select></label>
              <button className="action">Cadastrar categoria</button>
            </form>
          </details>
          <details><summary>Criar título</summary>
            <form className="identity-form" action={financeForm}>
              <Operation kind="title" />
              <label>Categoria<select name="category" defaultValue="" required>
                <option value="">Selecione</option>
                {view.categories.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.kind === "receivable" ? "A receber" : "A pagar"}</option>)}
              </select></label>
              <label>Devedor ou beneficiário<input name="counterparty" maxLength={120} required /></label>
              <label>Descrição<input name="description" maxLength={200} required /></label>
              <Amount />
              <label>Emissão<input name="date" type="date" required /></label>
              <label>Vencimento<input name="due" type="date" required /></label>
              <button className="action">Criar título</button>
            </form>
          </details>
        </>
      )}
      <h2>Contas a pagar e receber</h2>
      {view.titles.length === 0 && <p>Nenhum título cadastrado.</p>}
      {view.titles.map((title) => {
        const pending = title.kind === "payable" && !title.approved_by;
        const balance = BigInt(title.balance);
        const status = pending ? "Pendente de aprovação" : balance === 0n ? "Liquidado"
          : balance < BigInt(title.amount_cents) ? "Parcial" : title.kind === "payable" ? "Aprovado" : "Emitido";
        return (
          <details key={title.id}>
            <summary>{title.kind === "payable" ? "A pagar" : "A receber"} · {title.description} · {status}{title.overdue ? " · Vencido" : ""}</summary>
            <p>{title.counterparty} · vencimento {title.due_on.split("-").reverse().join("/")}</p>
            <p>Original {brl(title.amount_cents)} · pendente {brl(title.balance)}</p>
            {approver && pending && title.created_by !== view.actor.id && (
              <form className="identity-form" action={financeForm}>
                <Operation kind="approve" /><input type="hidden" name="title" value={title.id} />
                <p>Aprovar esta despesa de {brl(title.amount_cents)}?</p>
                <button className="action">Aprovar despesa</button>
              </form>
            )}
            {treasury && !pending && balance > 0n && (
              <form className="identity-form" action={financeForm}>
                <Operation kind="settle" /><input type="hidden" name="title" value={title.id} />
                <Account accounts={view.accounts} /><Amount />
                <label>Data do pagamento ou recebimento<input type="date" name="date" required /></label>
                <label>Forma<input name="method" maxLength={80} required /></label>
                <button className="action">Registrar baixa</button>
              </form>
            )}
          </details>
        );
      })}
      {treasury && (
        <details><summary>Registrar transferência entre contas</summary>
          <form className="identity-form" action={financeForm}>
            <Operation kind="transfer" />
            <Account accounts={view.accounts} label="Conta de origem" />
            <Account accounts={view.accounts} name="destination" label="Conta de destino" />
            <Amount /><label>Data<input type="date" name="date" required /></label>
            <button className="action">Registrar transferência</button>
          </form>
        </details>
      )}
      <h2>Baixas registradas</h2>
      {view.settlements.length === 0 && <p>Nenhuma baixa registrada.</p>}
      {view.settlements.map((item) => (
        <details key={item.id}>
          <summary>{item.description} · {brl(item.amount_cents)}{item.reversed ? " · Estornada" : ""}</summary>
          <p>Data {item.paid_on.split("-").reverse().join("/")}</p>
          <p><Link href={`/financeiro/recibos/${item.id}`}>Abrir recibo interno</Link></p>
          {treasury && !item.reversed && (
            <form className="identity-form" action={financeForm}>
              <Operation kind="reverse" /><input type="hidden" name="settlement" value={item.id} />
              <label>Justificativa<input name="reason" maxLength={500} required /></label>
              <label>Data do estorno<input type="date" name="date" required /></label>
              <p>O estorno reabrirá {brl(item.amount_cents)} do título e inverterá a movimentação de caixa.</p>
              <button className="action">Confirmar estorno</button>
            </form>
          )}
        </details>
      ))}
      <h2>Auditoria recente</h2>
      <ul>{view.operations.map((item) => <li key={item.id}>
        {item.occurred_at.toLocaleString("pt-BR",{ timeZone:"America/Sao_Paulo" })} · {operations[item.kind]} · operador {item.actor_id.slice(0,8)}
      </li>)}</ul>
    </main>
  );
}
