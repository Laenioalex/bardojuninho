import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { todosLocais } from "@/lib/queries";
import { FormAdversario, TituloAdmin } from "@/components/admin/formularios";
import { BotaoExcluir } from "@/components/admin/botao-excluir";
import { excluirAdversario } from "@/app/admin/actions";

export const metadata = { title: "Editar adversário" };

export default async function EditarAdversario({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [a] = await db.select().from(schema.adversarios).where(eq(schema.adversarios.id, id)).limit(1);
  if (!a) notFound();
  return (
    <div className="space-y-6">
      <TituloAdmin titulo={a.nome} voltar="/admin/adversarios">
        <Link href={`/admin/partidas/nova?adversario=${a.id}`} className="btn-gold text-xs">Marcar jogo</Link>
        <Link href={`/time/adversarios/${a.id}`} target="_blank" className="btn-ghost text-xs">Ver confronto</Link>
      </TituloAdmin>
      <FormAdversario a={a} locais={await todosLocais()} />
      <BotaoExcluir acao={excluirAdversario.bind(null, a.id)} pergunta={`Excluir ${a.nome}?`} />
    </div>
  );
}
