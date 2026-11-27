import Link from "next/link";
import { Plus, Navigation } from "lucide-react";
import { TituloAdmin } from "@/components/admin/formularios";
import { Vazio } from "@/components/ui";
import { baseEstatisticas, todosLocais } from "@/lib/queries";
import { resumoPor } from "@/lib/stats";

export const metadata = { title: "Locais" };

export default async function Locais() {
  const [ls, base] = await Promise.all([todosLocais(), baseEstatisticas(null)]);
  const resumo = new Map(resumoPor(base.partidas, (p) => p.localId).map((x) => [x.chave, x.resumo]));
  return (
    <>
      <TituloAdmin titulo="Locais de jogo">
        <Link href="/admin/locais/novo" className="btn-primary"><Plus className="size-4" /> Novo local</Link>
      </TituloAdmin>
      {ls.length === 0 ? (
        <Vazio>Cadastre os campos onde vocês jogam.</Vazio>
      ) : (
        <div className="card divide-y divide-line">
          {ls.map((l) => {
            const r = resumo.get(l.id);
            return (
              <div key={l.id} className="flex items-center gap-3 p-3">
                <Link href={`/admin/locais/${l.id}`} className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{l.nome}</div>
                  <div className="truncate text-xs text-muted">
                    {[l.tipoCampo, l.bairro, l.cidade].filter(Boolean).join(" · ") || "—"}
                  </div>
                </Link>
                <span className="hidden text-xs text-muted sm:block">{r ? `${r.jogos} jogos · ${r.aproveitamento}%` : "sem jogos"}</span>
                {l.mapsUrl && (
                  <a href={l.mapsUrl} target="_blank" rel="noreferrer" className="btn-ghost px-2.5" aria-label="Abrir no mapa">
                    <Navigation className="size-4 text-gold" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
