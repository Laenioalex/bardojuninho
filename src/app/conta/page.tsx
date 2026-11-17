import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentAccount } from "../../lib/access";
import { ownRegistry } from "../../lib/registry";
import { financeAccess } from "../../lib/finance-access";
import { IdentityForm } from "../identity-forms";

export default async function AccountPage() {
  const requestHeaders = await headers();
  const account = await currentAccount(requestHeaders);
  if (!account) redirect("/entrar");
  const registry = await ownRegistry(requestHeaders);
  const finance = await financeAccess(requestHeaders);

  return (
    <main className="container identity-page">
      <Link href="/">Bar do Juninho FC</Link>
      <h1>Minha conta</h1>
      <p>{account.name}</p>
      <p>{account.email}</p>
      <p><Link href="/comunicados">Meus comunicados e preferências</Link></p>
      <p><Link href="/prestacoes">Prestações publicadas para minha conta</Link></p>
      {registry && (
        <section>
          <h2>Meu cadastro no clube</h2>
          {registry.person.athlete && <p><Link href="/atleta">Minhas convocações e estatísticas</Link></p>}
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
        <section>
          <h2>Autenticação em dois fatores</h2>
          <p>Configure um aplicativo autenticador para acessar os recursos restritos.</p>
          <IdentityForm mode="enroll" />
        </section>
      )}
      {finance && account.enrolled && (
        account.verified ? <p><Link href="/financeiro">Acessar financeiro</Link></p>
          : <p>Entre novamente com seu segundo fator para acessar o financeiro.</p>
      )}
      {account.club_role === "admin" && account.enrolled && (
        account.verified ? (
          <>
            <p><Link href="/admin/contas">Administrar contas</Link></p>
            <p><Link href="/admin/cadastros">Gerenciar cadastros do clube</Link></p>
            <p><Link href="/admin/partidas">Gerenciar partidas e resultados</Link></p>
            <p><Link href="/admin/convocacoes">Gerenciar convocações e estatísticas</Link></p>
            <p><Link href="/admin/comunicados">Gerenciar comunicados</Link></p>
          </>
        )
          : <p>Entre novamente com seu segundo fator para administrar contas.</p>
      )}
      <IdentityForm mode="sign-out" />
    </main>
  );
}
