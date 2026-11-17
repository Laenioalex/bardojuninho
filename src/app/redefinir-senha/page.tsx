import Link from "next/link";
import { IdentityForm } from "../identity-forms";

export default function ResetPage() {
  return (
    <main className="container identity-page">
      <Link href="/recuperar-senha">Solicitar outro código</Link>
      <h1>Redefinir senha</h1>
      <IdentityForm mode="reset" />
    </main>
  );
}
