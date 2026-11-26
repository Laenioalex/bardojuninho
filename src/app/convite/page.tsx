import { AccessLayout } from "../access-layout";
import { IdentityForm } from "../identity-forms";
import { adminDestination } from "../admin-destinations";

export default async function InvitePage({ searchParams }: { searchParams: Promise<{ destino?: string }> }) {
  const destination = adminDestination((await searchParams).destino);
  const entry = destination ? "/entrar?destino=" + encodeURIComponent(destination.path) : "/entrar";
  return (
    <AccessLayout title="Ativar conta" back={{ href: entry, label: "Voltar para entrar" }}>
      <p>Use o código recebido no convite e escolha sua senha.</p>
      <IdentityForm mode="invite" destination={destination?.path} />
    </AccessLayout>
  );
}
