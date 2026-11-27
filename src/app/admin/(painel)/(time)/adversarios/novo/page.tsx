import { FormAdversario, TituloAdmin } from "@/components/admin/formularios";
import { todosLocais } from "@/lib/queries";

export const metadata = { title: "Novo adversário" };

export default async function NovoAdversario({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const v = (await searchParams).voltar;
  const voltar = v && v.startsWith("/admin/") ? v : undefined;
  return (
    <>
      <TituloAdmin titulo="Novo adversário" voltar={voltar ?? "/admin/adversarios"} />
      <FormAdversario locais={await todosLocais()} voltar={voltar} />
    </>
  );
}
