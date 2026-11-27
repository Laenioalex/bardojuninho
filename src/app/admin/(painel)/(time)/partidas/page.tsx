import Link from "next/link";
import { Plus, ClipboardList } from "lucide-react";
import { TituloAdmin } from "@/components/admin/formularios";
import { Escudo, SeletorTemporada, Vazio, temporadaDe } from "@/components/ui";
import { listarPartidas, temporadas } from "@/lib/queries";
import { agoraLocal, dataCurta, hora } from "@/lib/format";

export const metadata = { title: "Partidas" };

export default async function Partidas({ searchParams }: { searchParams: Promise<{ temporada?: string }> }) {
  const anos = await temporadas();
  const temporada = temporadaDe((await searchParams).temporada, anos);
  const lista = await listarPartidas({ ano: temporada });
  const agora = agoraLocal(-120);

  return (
    <>
      <TituloAdmin titulo="Partidas">
        <Link href="/admin/partidas/nova" className="btn-primary"><Plus className="size-4" /> Nova partida</Link>
      </TituloAdmin>
      <div className="mb-4"><SeletorTemporada anos={anos} atual={temporada} base="/admin/partidas" /></div>
      {lista.length === 0 ? (
        <Vazio>Nenhuma partida nesta temporada.</Vazio>
      ) : (
        <div className="card divide-y divide-line">
          {lista.map(({ partida: p, adversario: a, local }) => {
            const semSumula = p.status === "agendada" && p.dataHora < agora;
            return (
              <Link key={p.id} href={`/admin/partidas/${p.id}${semSumula ? "?aba=sumula" : ""}`} className="flex items-center gap-3 p-3 hover:bg-surface-2">
                <div className="w-20 shrink-0 text-xs">
                  <div className="font-semibold capitalize">{dataCurta(p.dataHora)}</div>
                  <div className="text-muted">{hora(p.dataHora)}</div>
                </div>
                <Escudo imagemId={a.escudoId} nome={a.nome} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{a.nome}</div>
                  <div className="truncate text-xs text-muted">{{ casa: "Em casa", fora: "Fora", neutro: "Neutro" }[p.mando]}{local && ` · ${local.nome}`}</div>
                </div>
                {p.status === "finalizada" && <span className="font-display text-xl font-bold">{p.golsPro}×{p.golsContra}</span>}
                {p.status === "cancelada" && <span className="chip border-loss/40 text-loss">Cancelada</span>}
                {semSumula && <span className="chip border-gold/50 text-gold"><ClipboardList className="size-3.5" /> Lançar súmula</span>}
                {p.status === "agendada" && !semSumula && <span className="chip">Agendada</span>}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
