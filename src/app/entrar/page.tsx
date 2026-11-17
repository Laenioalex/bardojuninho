import Link from "next/link";
import { IdentityForm } from "../identity-forms";

export default function SignInPage() {
  return (
    <main className="container identity-page">
      <Link href="/">Bar do Juninho FC</Link>
      <h1>Entrar</h1>
      <IdentityForm mode="login" />
      <p><Link href="/recuperar-senha">Esqueci minha senha</Link></p>
      <p><Link href="/convite">Tenho um convite</Link></p>
    </main>
  );
}
