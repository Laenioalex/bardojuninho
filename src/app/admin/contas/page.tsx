import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { administrator } from "../../../lib/access";
import { database } from "../../../lib/db";
import { AdminInvitationForm } from "../../identity-forms";
import { changeAccount } from "./actions";

export default async function AccountsPage() {
  if (!await administrator(await headers())) notFound();
  const { rows: accounts } = await database().query<{ id: string; email: string; club_status: string }>(
    'SELECT id, email, club_status FROM "user" WHERE club_role = \'member\' ORDER BY "createdAt" DESC LIMIT 50',
  );
  const { rows: events } = await database().query<{ id: string; action: string; created_at: Date }>(
    "SELECT id, action, created_at FROM identity_audit ORDER BY id DESC LIMIT 30",
  );
  const actions: Record<string, string> = {
    activate: "Conta ativada", invite: "Convite criado", revoke: "Sessões revogadas", suspend: "Conta suspensa",
  };
  const date = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo",
  });

  return (
    <main className="container identity-page">
      <Link href="/conta">Minha conta</Link>
      <h1>Administração de contas</h1>
      <h2>Convidar usuário</h2>
      <AdminInvitationForm />
      <h2>Contas recentes</h2>
      {accounts.length === 0 && <p>Nenhuma conta de usuário comum.</p>}
      <ul className="account-list">
        {accounts.map((account) => (
          <li key={account.id}>
            <p>{account.email} · {account.club_status === "active" ? "Ativa" : "Suspensa"}</p>
            {account.club_status === "active" && (
              <form action={changeAccount}>
                <input type="hidden" name="id" value={account.id} />
                <button name="operation" value="revoke">Revogar sessões</button>
                <button name="operation" value="suspend">Suspender conta</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <h2>Auditoria recente</h2>
      <ul>{events.map((event) => <li key={event.id}>{date.format(event.created_at)} · {actions[event.action] ?? event.action}</li>)}</ul>
    </main>
  );
}
