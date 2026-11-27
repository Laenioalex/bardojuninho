import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { FormJogador, TituloAdmin } from "@/components/admin/formularios";
import { BotaoExcluir } from "@/components/admin/botao-excluir";
import { excluirJogador } from "@/app/admin/actions";

export const metadata = { title: "Editar jogador" };

export default async function EditarJogador({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [j] = await db.select().from(schema.jogadores).where(eq(schema.jogadores.id, id)).limit(1);
  if (!j) notFound();
  return (
    <div className="space-y-6">
      <TituloAdmin titulo={j.apelido || j.nome} voltar="/admin/jogadores">
        <Link href={`/time/elenco/${j.id}`} target="_blank" className="btn-ghost text-xs">Ver perfil público</Link>
      </TituloAdmin>
      <FormJogador j={j} />
      <BotaoExcluir acao={excluirJogador.bind(null, j.id)} pergunta={`Excluir ${j.nome} definitivamente?`} />
    </div>
  );
}
