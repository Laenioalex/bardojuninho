import { asc } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { FormItemCardapio } from "@/components/admin/form-item-cardapio";

export const metadata = { title: "Novo item" };

export default async function NovoItem({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const cat = Number((await searchParams).categoria) || undefined;
  const cats = await db.select().from(schema.cardapioCategorias).orderBy(asc(schema.cardapioCategorias.ordem));
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Novo item do cardápio</h2>
      <FormItemCardapio categorias={cats} categoriaInicial={cat} />
    </div>
  );
}
