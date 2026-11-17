import Link from "next/link";
import { IdentityForm } from "../identity-forms";

export default function InvitePage() {
  return (
    <main className="container identity-page">
      <Link href="/entrar">Voltar para entrar</Link>
      <h1>Ativar conta</h1>
      <p>Use o código recebido no convite e escolha sua senha.</p>
      <IdentityForm mode="invite" />
    </main>
  );
}
