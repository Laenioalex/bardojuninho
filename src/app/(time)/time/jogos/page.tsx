import Link from "next/link";
import { PartidaCard } from "@/components/partida-card";
import { SeletorTemporada, Vazio, temporadaDe } from "@/components/ui";
import { lerConfig } from "@/lib/config";
import { listarPartidas, temporadas } from "@/lib/queries";
import { MESES_LONGOS, mes } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jogos" };

type Props = { searchParams: Promise<{ temporada?: string; aba?: string }> };

export default async function Jogos({ searchParams }: Props) {
  const sp = await searchParams;
  const anos = await temporadas();
  const temporada = temporadaDe(sp.temporada, anos);
  const aba = sp.aba === "resultados" ? "resultados" : sp.aba === "todos" ? "todos" : "agenda";
  const [cfg, lista] = await Promise.all([
    lerConfig(),
    listarPartidas({
      ano: temporada,
      status: aba === "agenda" ? "agendada" : aba === "resultados" ? "finalizada" : undefined,
      ordem: aba === "agenda" ? "asc" : "desc",
    }),
  ]);

  // agrupa por mês
  const grupos = new Map<string, typeof lista>();
  for (const i of lista) {
    const k = `${MESES_LONGOS[mes(i.partida.dataHora) - 1]} ${i.partida.dataHora.slice(0, 4)}`;
    grupos.set(k, [...(grupos.get(k) ?? []), i]);
  }

  const qsTemporada = temporada ? `&temporada=${temporada}` : "&temporada=todas";
  const tab = (id: string, label: string) => (
    <Link
      href={`/time/jogos?aba=${id}${qsTemporada}`}
      className={`rounded-lg px-4 py-2 text-sm font-semibold ${aba === id ? "bg-brand text-white" : "text-muted hover:text-text"}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Calendário</div>
          <h1 className="text-4xl font-extrabold">Jogos</h1>
        </div>
        <SeletorTemporada anos={anos} atual={temporada} base="/time/jogos" />
      </div>
      <div className="card inline-flex gap-1 p-1">
        {tab("agenda", "Agenda")}
        {tab("resultados", "Resultados")}
        {tab("todos", "Todos")}
      </div>
      {lista.length === 0 ? (
        <Vazio>{aba === "agenda" ? "Nenhum jogo agendado nesta temporada." : "Nenhum jogo encontrado."}</Vazio>
      ) : (
        [...grupos.entries()].map(([mesNome, itens]) => (
          <section key={mesNome}>
            <h2 className="mb-3 text-sm font-bold text-muted">{mesNome}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {itens.map((i) => (
                <PartidaCard key={i.partida.id} item={i} nomeClube={cfg.nome_curto} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
