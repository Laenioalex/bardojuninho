import Link from "next/link";
import { IdentityForm } from "../identity-forms";

export default function RecoveryPage() {
  return (
    <main className="container identity-page">
      <Link href="/entrar">Voltar para entrar</Link>
      <h1>Recuperar senha</h1>
      <IdentityForm mode="request-reset" />
      <Link href="/redefinir-senha">Já tenho um código</Link>
    </main>
  );
}
