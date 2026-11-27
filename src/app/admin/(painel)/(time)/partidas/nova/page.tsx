import Link from "next/link";
import { FormPartida, TituloAdmin } from "@/components/admin/formularios";
import { todasCompeticoes, todosAdversarios, todosLocais } from "@/lib/queries";

export const metadata = { title: "Nova partida" };

export default async function NovaPartida({ searchParams }: { searchParams: Promise<{ adversario?: string }> }) {
  const adv = Number((await searchParams).adversario) || undefined;
  const [adversarios, locais, competicoes] = await Promise.all([todosAdversarios(), todosLocais(), todasCompeticoes()]);
  return (
    <>
      <TituloAdmin titulo="Nova partida" voltar="/admin/partidas" />
      {adversarios.length === 0 ? (
        <div className="card p-5 text-sm">
          Antes de marcar um jogo, cadastre o adversário.{" "}
          <Link href="/admin/adversarios/novo?voltar=/admin/partidas/nova" className="text-gold hover:underline">Cadastrar adversário</Link>
        </div>
      ) : (
        <FormPartida adversarios={adversarios} locais={locais} competicoes={competicoes} adversarioInicial={adv} />
      )}
    </>
  );
}
