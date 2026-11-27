import Link from "next/link";
import { Plus, MessageCircle } from "lucide-react";
import { TituloAdmin } from "@/components/admin/formularios";
import { Avatar, Vazio } from "@/components/ui";
import { baseEstatisticas, todosJogadores } from "@/lib/queries";
import { estatisticasJogadores } from "@/lib/stats";
import { linkWhatsapp, POSICAO_NOME } from "@/lib/format";

export const metadata = { title: "Jogadores" };

export default async function Jogadores({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().toLowerCase();
  const [js, base] = await Promise.all([todosJogadores(), baseEstatisticas(null)]);
  const stats = estatisticasJogadores(base.partidas, base.eventos, base.participacoes);
  const lista = q ? js.filter((j) => `${j.nome} ${j.apelido ?? ""} ${j.numero ?? ""}`.toLowerCase().includes(q)) : js;

  return (
    <>
      <TituloAdmin titulo="Jogadores">
        <Link href="/admin/jogadores/novo" className="btn-primary"><Plus className="size-4" /> Novo jogador</Link>
      </TituloAdmin>
      <form className="mb-4">
        <input name="q" defaultValue={q} placeholder="Buscar por nome, apelido ou número…" />
      </form>
      {lista.length === 0 ? (
        <Vazio>{q ? "Ninguém encontrado." : "Cadastre o primeiro jogador do elenco."}</Vazio>
      ) : (
        <div className="card divide-y divide-line">
          {lista.map((j) => {
            const s = stats.get(j.id);
            return (
              <div key={j.id} className={`flex items-center gap-3 p-3 ${j.ativo ? "" : "opacity-50"}`}>
                <Link href={`/admin/jogadores/${j.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar fotoId={j.fotoId} nome={j.nome} numero={j.numero} size={40} />
                  <div className="min-w-0">
                    <div className="truncate font-semibold">
                      {j.apelido || j.nome} {!j.ativo && <span className="chip ml-1 py-0 text-[10px]">inativo</span>}
                    </div>
                    <div className="truncate text-xs text-muted">
                      {j.numero != null && `#${j.numero} · `}
                      {j.posicao ? POSICAO_NOME[j.posicao] : "Sem posição"}
                      {j.apelido && ` · ${j.nome}`}
                    </div>
                  </div>
                </Link>
                <div className="hidden gap-4 text-center text-xs text-muted sm:flex">
                  <span><b className="block text-sm text-text">{s?.jogos ?? 0}</b>jogos</span>
                  <span><b className="block text-sm text-text">{s?.gols ?? 0}</b>gols</span>
                  <span><b className="block text-sm text-text">{s?.assistencias ?? 0}</b>assist.</span>
                </div>
                {j.whatsapp && (
                  <a href={linkWhatsapp(j.whatsapp)} target="_blank" rel="noreferrer" className="btn-ghost px-2.5" aria-label={`WhatsApp de ${j.nome}`}>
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
