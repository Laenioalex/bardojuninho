import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { MapPin, Check, X } from "lucide-react";
import { db, schema } from "@/lib/db";
import { Escudo } from "@/components/ui";
import { agoraLocal, dataCurta, hora, minutosAte } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Confirmar presença", robots: { index: false } };

async function carregar(token: string) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) return null;
  const [linha] = await db
    .select({ part: schema.participacoes, partida: schema.partidas, jogador: schema.jogadores, adversario: schema.adversarios, local: schema.locais })
    .from(schema.participacoes)
    .innerJoin(schema.partidas, eq(schema.partidas.id, schema.participacoes.partidaId))
    .innerJoin(schema.jogadores, eq(schema.jogadores.id, schema.participacoes.jogadorId))
    .innerJoin(schema.adversarios, eq(schema.adversarios.id, schema.partidas.adversarioId))
    .leftJoin(schema.locais, eq(schema.locais.id, schema.partidas.localId))
    .where(eq(schema.participacoes.token, token))
    .limit(1);
  return linha ?? null;
}

async function responder(formData: FormData) {
  "use server";
  const token = String(formData.get("token"));
  const resposta = formData.get("resposta") === "confirmado" ? "confirmado" : "recusou";
  const l = await carregar(token);
  // só aceita resposta até o início do jogo, e para jogo ainda agendado
  if (!l || l.partida.status !== "agendada" || minutosAte(l.partida.dataHora) <= 0) return;
  await db
    .update(schema.participacoes)
    .set({ resposta, respondidoEm: agoraLocal() })
    .where(and(eq(schema.participacoes.token, token)));
  revalidatePath(`/confirmar/${token}`);
}

export default async function Confirmar({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const l = await carregar(token);
  if (!l) notFound();
  const { part, partida, jogador, adversario, local } = l;
  const aberto = partida.status === "agendada" && minutosAte(partida.dataHora) > 0;

  return (
    <div className="mx-auto max-w-md">
      <div className="card faixa p-6 text-center">
        <div className="eyebrow">Convocação</div>
        <h1 className="mt-2 text-3xl font-extrabold">E aí, {jogador.apelido || jogador.nome.split(" ")[0]}!</h1>
        <p className="mt-1 text-sm text-muted">Você foi convocado para:</p>
        <div className="my-5 flex items-center justify-center gap-4">
          <Escudo nosso nome="Bar do Juninho" size={56} />
          <span className="font-display text-xl font-bold text-muted">VS</span>
          <Escudo imagemId={adversario.escudoId} nome={adversario.nome} size={56} />
        </div>
        <div className="font-display text-2xl font-bold uppercase">{adversario.nome}</div>
        <p className="mt-1 text-sm capitalize">{dataCurta(partida.dataHora)} · {hora(partida.dataHora)}</p>
        {local && (
          <p className="mt-1 flex items-center justify-center gap-1 text-sm text-muted">
            <MapPin className="size-4" /> {local.mapsUrl ? <a href={local.mapsUrl} className="underline" target="_blank" rel="noreferrer">{local.nome}</a> : local.nome}
          </p>
        )}

        <div className="mt-6 rounded-xl border border-line bg-bg/50 p-3 text-sm">
          Sua resposta:{" "}
          <b className={part.resposta === "confirmado" ? "text-win" : part.resposta === "recusou" ? "text-loss" : "text-muted"}>
            {{ confirmado: "Confirmado ✅", recusou: "Não vou ❌", pendente: "Ainda não respondeu" }[part.resposta]}
          </b>
        </div>

        {aberto ? (
          <form action={responder} className="mt-4 grid grid-cols-2 gap-3">
            <input type="hidden" name="token" value={token} />
            <button name="resposta" value="confirmado" className="btn bg-win py-4 text-base text-black hover:bg-win/90">
              <Check className="size-5" /> Tô dentro
            </button>
            <button name="resposta" value="recusou" className="btn-danger py-4 text-base">
              <X className="size-5" /> Não vou
            </button>
          </form>
        ) : (
          <p className="mt-4 text-sm text-muted">As respostas para este jogo estão encerradas.</p>
        )}
      </div>
    </div>
  );
}
