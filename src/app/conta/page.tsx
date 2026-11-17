import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentAccount } from "../../lib/access";
import { IdentityForm } from "../identity-forms";

export default async function AccountPage() {
  const account = await currentAccount(await headers());
  if (!account) redirect("/entrar");

  return (
    <main className="container identity-page">
      <Link href="/">Bar do Juninho FC</Link>
      <h1>Minha conta</h1>
      <p>{account.name}</p>
      <p>{account.email}</p>
      {account.club_role === "admin" && !account.enrolled && (
        <section>
          <h2>Autenticação em dois fatores</h2>
          <p>Configure um aplicativo autenticador para administrar contas.</p>
          <IdentityForm mode="enroll" />
        </section>
      )}
      {account.club_role === "admin" && account.enrolled && (
        account.verified ? <p><Link href="/admin/contas">Administrar contas</Link></p>
          : <p>Entre novamente com seu segundo fator para administrar contas.</p>
      )}
      <IdentityForm mode="sign-out" />
    </main>
  );
}
