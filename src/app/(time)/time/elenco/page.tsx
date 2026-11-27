import Link from "next/link";
import { Avatar, Vazio } from "@/components/ui";
import { baseEstatisticas, todosJogadores } from "@/lib/queries";
import { estatisticasJogadores } from "@/lib/stats";
import { agoraLocal, ano, POSICAO_NOME } from "@/lib/format";
import { POSICOES } from "@/lib/db/schema";

export const dynamic = "force-dynamic";
export const metadata = { title: "Elenco" };

export default async function Elenco({ searchParams }: { searchParams: Promise<{ ex?: string }> }) {
  const mostrarEx = (await searchParams).ex === "1";
  const temporada = ano(agoraLocal());
  const [js, base] = await Promise.all([todosJogadores(), baseEstatisticas(temporada)]);
  const stats = estatisticasJogadores(base.partidas, base.eventos, base.participacoes);
  const ativos = js.filter((j) => j.ativo);
  const ex = js.filter((j) => !j.ativo);

  const grupos = [...POSICOES, null].map((pos) => ({
    pos,
    lista: ativos.filter((j) => (j.posicao ?? null) === pos),
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Temporada {temporada}</div>
          <h1 className="text-4xl font-extrabold">Elenco</h1>
          <p className="text-sm text-muted">{ativos.length} atletas ativos</p>
        </div>
        {ex.length > 0 && (
          <Link href={mostrarEx ? "/time/elenco" : "/time/elenco?ex=1"} className="btn-ghost text-xs">
            {mostrarEx ? "Ocultar ex-atletas" : `Ver ex-atletas (${ex.length})`}
          </Link>
        )}
      </div>

      {ativos.length === 0 && <Vazio>Nenhum atleta cadastrado ainda.</Vazio>}

      {grupos
        .filter((g) => g.lista.length)
        .map((g) => (
          <section key={g.pos ?? "outros"}>
            <h2 className="mb-3 text-lg font-bold text-muted">{g.pos ? POSICAO_NOME[g.pos] + "s" : "Outros"}</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {g.lista.map((j) => {
                const s = stats.get(j.id);
                return (
                  <Link key={j.id} href={`/time/elenco/${j.id}`} className="card group relative overflow-hidden p-4 transition-colors hover:border-gold/50">
                    <span className="pointer-events-none absolute -right-2 -top-4 font-display text-7xl font-extrabold text-white/[0.04] group-hover:text-brand/10">
                      {j.numero ?? ""}
                    </span>
                    <Avatar fotoId={j.fotoId} nome={j.nome} numero={j.numero} size={56} />
                    <div className="mt-3 truncate font-semibold">{j.apelido || j.nome}</div>
                    <div className="text-xs text-muted">
                      {j.numero != null && `#${j.numero} · `}
                      {j.posicao ? POSICAO_NOME[j.posicao] : "Posição a definir"}
                    </div>
                    <div className="mt-3 flex gap-3 text-xs text-muted">
                      <span><b className="text-text">{s?.jogos ?? 0}</b> J</span>
                      <span><b className="text-text">{s?.gols ?? 0}</b> G</span>
                      <span><b className="text-text">{s?.assistencias ?? 0}</b> A</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}

      {mostrarEx && ex.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-muted">Ex-atletas</h2>
          <div className="grid grid-cols-2 gap-3 opacity-70 sm:grid-cols-3 lg:grid-cols-4">
            {ex.map((j) => (
              <Link key={j.id} href={`/time/elenco/${j.id}`} className="card flex items-center gap-3 p-3 hover:border-muted">
                <Avatar fotoId={j.fotoId} nome={j.nome} numero={j.numero} size={36} />
                <span className="truncate text-sm font-semibold">{j.apelido || j.nome}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
