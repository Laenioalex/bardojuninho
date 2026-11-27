import Link from "next/link";
import { MapPin } from "lucide-react";
import { Escudo, Vazio } from "@/components/ui";
import { baseEstatisticas, todosAdversarios } from "@/lib/queries";
import { resumoPor } from "@/lib/stats";

export const dynamic = "force-dynamic";
export const metadata = { title: "Adversários" };

export default async function Adversarios() {
  const [advs, base] = await Promise.all([todosAdversarios(), baseEstatisticas(null)]);
  const resumo = new Map(resumoPor(base.partidas, (p) => p.adversarioId).map((x) => [x.chave, x.resumo]));
  const ordenados = [...advs].sort((a, b) => (resumo.get(b.id)?.jogos ?? 0) - (resumo.get(a.id)?.jogos ?? 0) || a.nome.localeCompare(b.nome));

  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Confrontos</div>
        <h1 className="text-4xl font-extrabold">Adversários</h1>
        <p className="text-sm text-muted">{advs.length} times enfrentados ou cadastrados</p>
      </div>
      {advs.length === 0 && <Vazio>Nenhum adversário cadastrado.</Vazio>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ordenados.map((a) => {
          const r = resumo.get(a.id);
          return (
            <Link key={a.id} href={`/time/adversarios/${a.id}`} className="card flex items-center gap-4 p-4 transition-colors hover:border-muted">
              <Escudo imagemId={a.escudoId} nome={a.nome} size={52} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{a.nome}</div>
                {(a.bairro || a.cidade) && (
                  <div className="flex items-center gap-1 truncate text-xs text-muted">
                    <MapPin className="size-3" /> {[a.bairro, a.cidade].filter(Boolean).join(", ")}
                  </div>
                )}
                <div className="mt-1.5 text-xs">
                  {r ? (
                    <>
                      <b className="text-win">{r.v}V</b> · <b>{r.e}E</b> · <b className="text-loss">{r.d}D</b>
                      <span className="text-muted"> · {r.gp}:{r.gc}</span>
                    </>
                  ) : (
                    <span className="text-muted">Nunca enfrentado</span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
