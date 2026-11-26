import { adminNavigationDenied, adminPageHeaders } from "../admin-navigation";
import { AdminFrame } from "../admin-frame";
import { administrator } from "../../../lib/access";
import { database } from "../../../lib/db";
import { AdminInvitationForm } from "../../identity-forms";
import { changeAccount } from "./actions";

export default async function AccountsPage() {
  const requestHeaders = await adminPageHeaders();
  if (!await administrator(requestHeaders)) return adminNavigationDenied(requestHeaders, "contas");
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
    <AdminFrame section="contas" title="Administração de contas">
      <div className="club-account-grid">
        <section className="panel">
          <h2>Convidar usuário</h2>
          <AdminInvitationForm />
        </section>
        <section className="panel">
          <h2>Contas recentes</h2>
          {accounts.length === 0 && <p>Nenhuma conta de usuário comum.</p>}
          <ul className="account-list">
            {accounts.map((account) => (
              <li key={account.id}>
                <p><strong>{account.email}</strong> <span className="club-account-status">{account.club_status === "active" ? "Ativa" : "Suspensa"}</span></p>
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
        </section>
        <section className="panel">
          <h2>Auditoria recente</h2>
          {events.length === 0 ? <p>Nenhum evento registrado.</p> : (
            <ul className="match-list">
              {events.map((event) => (
                <li key={event.id}>
                  <strong>{actions[event.action] ?? event.action}</strong>
                  <time dateTime={event.created_at.toISOString()}>{date.format(event.created_at)}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminFrame>
  );
}
