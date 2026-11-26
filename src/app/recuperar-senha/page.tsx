import Link from "next/link";
import { AccessLayout } from "../access-layout";
import { IdentityForm } from "../identity-forms";

export default function RecoveryPage() {
  return (
    <AccessLayout title="Recuperar senha" back={{ href: "/entrar", label: "Voltar para entrar" }}
      links={<Link href="/redefinir-senha">Já tenho um código</Link>}
    >
      <IdentityForm mode="request-reset" />
    </AccessLayout>
  );
}
