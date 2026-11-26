import { AccessLayout } from "../access-layout";
import { IdentityForm } from "../identity-forms";

export default function ResetPage() {
  return (
    <AccessLayout title="Redefinir senha" back={{ href: "/recuperar-senha", label: "Solicitar outro código" }}>
      <IdentityForm mode="reset" />
    </AccessLayout>
  );
}
