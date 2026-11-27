import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { FormLocal, TituloAdmin } from "@/components/admin/formularios";
import { BotaoExcluir } from "@/components/admin/botao-excluir";
import { excluirLocal } from "@/app/admin/actions";

export const metadata = { title: "Editar local" };

export default async function EditarLocal({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [l] = await db.select().from(schema.locais).where(eq(schema.locais.id, id)).limit(1);
  if (!l) notFound();
  return (
    <div className="space-y-6">
      <TituloAdmin titulo={l.nome} voltar="/admin/locais" />
      <FormLocal l={l} />
      <BotaoExcluir acao={excluirLocal.bind(null, l.id)} pergunta={`Excluir ${l.nome}? As partidas nele ficarão sem local.`} />
    </div>
  );
}
