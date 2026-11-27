import Link from "next/link";
import { Plus, MessageCircle } from "lucide-react";
import { TituloAdmin } from "@/components/admin/formularios";
import { Escudo, Vazio } from "@/components/ui";
import { baseEstatisticas, todosAdversarios } from "@/lib/queries";
import { resumoPor } from "@/lib/stats";
import { linkWhatsapp } from "@/lib/format";

export const metadata = { title: "Adversários" };

export default async function Adversarios({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().toLowerCase();
  const [advs, base] = await Promise.all([todosAdversarios(), baseEstatisticas(null)]);
  const resumo = new Map(resumoPor(base.partidas, (p) => p.adversarioId).map((x) => [x.chave, x.resumo]));
  const lista = q ? advs.filter((a) => `${a.nome} ${a.bairro ?? ""} ${a.cidade ?? ""}`.toLowerCase().includes(q)) : advs;

  return (
    <>
      <TituloAdmin titulo="Adversários">
        <Link href="/admin/adversarios/novo" className="btn-primary"><Plus className="size-4" /> Novo adversário</Link>
      </TituloAdmin>
      <form className="mb-4">
        <input name="q" defaultValue={q} placeholder="Buscar por nome, bairro ou cidade…" />
      </form>
      {lista.length === 0 ? (
        <Vazio>{q ? "Nenhum time encontrado." : "Cadastre os times que vocês enfrentam."}</Vazio>
      ) : (
        <div className="card divide-y divide-line">
          {lista.map((a) => {
            const r = resumo.get(a.id);
            return (
              <div key={a.id} className="flex items-center gap-3 p-3">
                <Link href={`/admin/adversarios/${a.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Escudo imagemId={a.escudoId} nome={a.nome} size={40} />
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{a.nome}</div>
                    <div className="truncate text-xs text-muted">
                      {[a.bairro, a.cidade].filter(Boolean).join(", ") || "—"}
                      {a.contatoNome && ` · ${a.contatoNome}`}
                    </div>
                  </div>
                </Link>
                <span className="hidden text-xs text-muted sm:block">{r ? `${r.v}V ${r.e}E ${r.d}D` : "sem jogos"}</span>
                {a.contatoWhatsapp && (
                  <a href={linkWhatsapp(a.contatoWhatsapp)} target="_blank" rel="noreferrer" className="btn-ghost px-2.5" aria-label={`WhatsApp de ${a.nome}`}>
                    <MessageCircle className="size-4 text-win" />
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
