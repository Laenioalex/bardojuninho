import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentAccount } from "../../lib/access";
import { ownRegistry } from "../../lib/registry";
import { financeAccess } from "../../lib/finance-access";
import { IdentityForm } from "../identity-forms";
import { adminDestination } from "../admin-destinations";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ destino?: string }> }) {
  const destination = adminDestination((await searchParams).destino);
  const destinationQuery = destination ? "?destino=" + encodeURIComponent(destination.path) : "";
  const requestHeaders = await headers();
  const account = await currentAccount(requestHeaders);
  if (!account) redirect("/entrar" + destinationQuery);
  if (destination && account.club_role === "admin" && account.enrolled && account.verified) redirect(destination.path);
  const registry = await ownRegistry(requestHeaders);
  const finance = await financeAccess(requestHeaders);

  return (
    <div className="club-home club-account">
      <header className="site-header">
        <div className="container header-content">
          <Link className="club-name" href="/">Bar do Juninho FC</Link>
          <IdentityForm mode="sign-out" />
        </div>
      </header>
      <main className="container identity-page">
        <div className="club-account-heading">
          <h1>Minha conta</h1>
          <p><strong>{account.name}</strong></p>
          <p>{account.email}</p>
          {destination && account.club_role !== "admin" && <p role="status">Acesso reservado à administração.</p>}
        </div>
        <div className="club-account-grid">
          <section className="panel">
            <h2>Meu espaço</h2>
            <ul className="club-account-links">
              <li><Link href="/comunicados">Meus comunicados e preferências</Link></li>
              <li><Link href="/prestacoes">Prestações publicadas para minha conta</Link></li>
              {registry?.person.athlete && <li><Link href="/atleta">Minhas convocações e estatísticas</Link></li>}
            </ul>
          </section>
          {registry && (
            <section className="panel">
              <h2>Meu cadastro no clube</h2>
              <p>{registry.person.name}</p>
              {registry.person.sporting_name && <p>Nome esportivo: {registry.person.sporting_name}</p>}
              {registry.person.position && <p>Posição: {registry.person.position}</p>}
              {registry.person.shirt_number !== null && <p>Número da camisa: {registry.person.shirt_number}</p>}
              {registry.memberships.length > 0 && (
                <ul>{registry.memberships.map((item) => (
                  <li key={item.id}>{item.label} · início {item.starts_on.split("-").reverse().join("/")} · {item.ends_on ? `encerramento ${item.ends_on.split("-").reverse().join("/")}` : "sem data de encerramento"}</li>
                ))}</ul>
              )}
            </section>
          )}
          {(account.club_role === "admin" || finance) && !account.enrolled && (
            <section className="panel">
              <h2>Autenticação em dois fatores</h2>
              <p>Configure um aplicativo autenticador para acessar os recursos restritos.</p>
              <IdentityForm mode="enroll" destination={destination?.path} />
            </section>
          )}
          {finance && account.enrolled && (
            <section className="panel">
              <h2>Financeiro</h2>
              {account.verified
                ? <ul className="club-account-links"><li><Link href="/financeiro">Acessar financeiro</Link></li></ul>
                : <p>Entre novamente com seu segundo fator para acessar o financeiro.</p>}
            </section>
          )}
          {account.club_role === "admin" && account.enrolled && (
            <section className="panel">
              <h2>Administração</h2>
              {account.verified ? (
                <ul className="club-account-links">
                  <li><Link href="/admin">Abrir painel administrativo</Link></li>
                  <li><Link href="/admin/contas">Administrar contas</Link></li>
                  <li><Link href="/admin/cadastros">Gerenciar cadastros do clube</Link></li>
                  <li><Link href="/admin/partidas">Gerenciar partidas e resultados</Link></li>
                  <li><Link href="/admin/jogos-entre-times">Gerenciar jogos entre times</Link></li>
                  <li><Link href="/admin/convocacoes">Gerenciar convocações e estatísticas</Link></li>
                  <li><Link href="/admin/artilharia">Consultar artilharia</Link></li>
                  <li><Link href="/admin/comunicados">Gerenciar comunicados</Link></li>
                </ul>
              ) : <p><Link href={"/entrar" + destinationQuery}>Entre novamente com seu segundo fator</Link> para administrar o clube.</p>}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
