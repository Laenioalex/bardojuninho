import Link from "next/link";
import { AccessLayout } from "../access-layout";
import { IdentityForm } from "../identity-forms";
import { adminDestination } from "../admin-destinations";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ destino?: string }> }) {
  const destination = adminDestination((await searchParams).destino);
  const invitePath = destination ? "/convite?destino=" + encodeURIComponent(destination.path) : "/convite";
  return (
    <AccessLayout title="Entrar" links={
      <>
        <Link href="/recuperar-senha">Esqueci minha senha</Link>
        <Link href={invitePath}>Tenho um convite</Link>
      </>
    }>
      {destination && <p>Acesso a {destination.label} exige uma conta administrativa com verificação em duas etapas.</p>}
      <IdentityForm mode="login" destination={destination?.path} />
    </AccessLayout>
  );
}
