import { FormLocal, TituloAdmin } from "@/components/admin/formularios";

export const metadata = { title: "Novo local" };

export default function NovoLocal() {
  return (
    <>
      <TituloAdmin titulo="Novo local" voltar="/admin/locais" />
      <FormLocal />
    </>
  );
}
