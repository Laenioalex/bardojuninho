import { randomUUID } from "node:crypto";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { statementAdmin } from "../../../lib/statements";
import { statementForm } from "./actions";

export default async function StatementsAdminPage({ searchParams }: { searchParams:Promise<{ resultado?:string }> }) {
  const view = await statementAdmin(await headers());
  if (!view) notFound();
  const { resultado } = await searchParams;
  return (
    <main className="container identity-page">
      <Link href="/financeiro">Financeiro</Link>
      <h1>Prestação de contas</h1>
      {resultado === "saved" && <p role="status">Operação registrada.</p>}
      {resultado === "invalid" && <p role="alert">Confira o período, os destinatários e o estado da versão.</p>}
      {resultado === "stale" && <p role="alert">Os lançamentos mudaram. Gere uma nova versão para revisão e aprovação.</p>}
      {view.actor.permissions.includes("treasury") && (
        <form className="identity-form" action={statementForm}>
          <input type="hidden" name="id" value={randomUUID()} />
          <input type="hidden" name="operation" value="create" />
          <label>Início do período<input name="start" type="date" required /></label>
          <label>Fim do período<input name="end" type="date" required /></label>
          <p>Base de caixa, conforme a data registrada das movimentações.</p>
          <label>Observação interna ou justificativa da retificação<input name="reason" maxLength={500} required /></label>
          <fieldset>
            <legend>Destinatários da versão publicada</legend>
            {view.readers.length === 0 && <p>Vincule contas ativas a pessoas com vínculo vigente antes de preparar a prestação.</p>}
            {view.readers.map((reader)=><label key={reader.id}>
              <input name="reader" type="checkbox" value={reader.id} /> {reader.name} ({reader.id.slice(0,8)})
            </label>)}
          </fieldset>
          <button className="action">Preparar versão para revisão</button>
        </form>
      )}
      <h2>Versões</h2>
      {view.statements.length === 0 && <p>Nenhuma prestação preparada.</p>}
      <ul className="match-list">{view.statements.map((item)=><li key={item.id}>
        <strong>{item.starts_on.split("-").reverse().join("/")} a {item.ends_on.split("-").reverse().join("/")} · versão {item.version}</strong>
        <span>{item.published_at ? "Publicada" : item.approved_by ? "Aprovada" : "Em revisão"}</span>
        <p><Link href={`/prestacoes/${item.id}`}>Conferir relatório</Link></p>
        {view.actor.permissions.includes("approver") && item.created_by !== view.actor.id && !item.published_at && (
          <form className="identity-form" action={statementForm}>
            <input type="hidden" name="id" value={item.id} />
            <input type="hidden" name="operation" value={item.approved_by ? "publish" : "approve"} />
            <p>{item.approved_by ? "Liberar esta versão aos destinatários selecionados?" : "Aprovar o relatório e seus destinatários após a conferência?"}</p>
            <button className="action">{item.approved_by ? "Publicar versão aprovada" : "Aprovar versão"}</button>
          </form>
        )}
      </li>)}</ul>
    </main>
  );
}
