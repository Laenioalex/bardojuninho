import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { FormItemCardapio } from "@/components/admin/form-item-cardapio";
import { BotaoExcluir } from "@/components/admin/botao-excluir";
import { excluirItem } from "../../actions";

export const metadata = { title: "Editar item" };

export default async function EditarItem({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [[item], cats] = await Promise.all([
    db.select().from(schema.cardapioItens).where(eq(schema.cardapioItens.id, id)).limit(1),
    db.select().from(schema.cardapioCategorias).orderBy(asc(schema.cardapioCategorias.ordem)),
  ]);
  if (!item) notFound();
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">{item.nome}</h2>
      <FormItemCardapio item={item} categorias={cats} />
      <BotaoExcluir acao={excluirItem.bind(null, item.id)} pergunta={`Tirar ${item.nome} do cardápio?`} />
    </div>
  );
}
