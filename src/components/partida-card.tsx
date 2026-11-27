import Link from "next/link";
import { MapPin } from "lucide-react";
import { Escudo, ResultadoBadge } from "@/components/ui";
import { dataCurta, hora } from "@/lib/format";
import { resultado } from "@/lib/stats";
import type { PartidaLista } from "@/lib/queries";

export function Placar({ golsPro, golsContra, mando, grande }: { golsPro: number; golsContra: number; mando: string; grande?: boolean }) {
  // mandante à esquerda
  const [a, b] = mando === "fora" ? [golsContra, golsPro] : [golsPro, golsContra];
  return (
    <span className={`font-display font-bold tabular-nums ${grande ? "text-5xl md:text-6xl" : "text-2xl"}`}>
      {a}<span className="mx-1.5 text-muted">×</span>{b}
    </span>
  );
}

export function PartidaCard({ item, nomeClube }: { item: PartidaLista; nomeClube: string }) {
  const { partida: p, adversario: adv, local, competicao } = item;
  const finalizada = p.status === "finalizada" && p.golsPro != null && p.golsContra != null;
  const cancelada = p.status === "cancelada";
  const nos = { nome: nomeClube, el: <Escudo nosso nome={nomeClube} size={36} /> };
  const eles = { nome: adv.nome, el: <Escudo imagemId={adv.escudoId} nome={adv.nome} size={36} /> };
  const [esq, dir] = p.mando === "fora" ? [eles, nos] : [nos, eles];

  return (
    <Link href={`/time/jogos/${p.id}`} className={`card block p-4 transition-colors hover:border-muted ${cancelada ? "opacity-60" : ""}`}>
      <div className="mb-3 flex items-center justify-between text-xs text-muted">
        <span className="font-semibold uppercase tracking-wider">
          {dataCurta(p.dataHora)} · {hora(p.dataHora)}
        </span>
        <span className="flex items-center gap-2">
          {competicao && <span className="chip py-0.5">{competicao.nome}</span>}
          {cancelada && <span className="chip border-loss/40 py-0.5 text-loss">Cancelado</span>}
          {finalizada && <ResultadoBadge r={resultado({ golsPro: p.golsPro!, golsContra: p.golsContra! })} size="sm" />}
        </span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex min-w-0 flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2.5 sm:text-left">
          {esq.el}
          <span className="line-clamp-2 text-sm font-semibold leading-tight sm:truncate">{esq.nome}</span>
        </div>
        <div className="text-center">
          {finalizada ? (
            <Placar golsPro={p.golsPro!} golsContra={p.golsContra!} mando={p.mando} />
          ) : (
            <span className="font-display text-lg font-bold text-muted">VS</span>
          )}
        </div>
        <div className="flex min-w-0 flex-col items-center gap-1.5 text-center sm:flex-row-reverse sm:gap-2.5 sm:text-right">
          {dir.el}
          <span className="line-clamp-2 text-sm font-semibold leading-tight sm:truncate">{dir.nome}</span>
        </div>
      </div>
      {local && (
        <div className="mt-3 flex items-center gap-1 text-xs text-muted">
          <MapPin className="size-3.5" /> {local.nome}
          {local.bairro && ` · ${local.bairro}`}
        </div>
      )}
    </Link>
  );
}
