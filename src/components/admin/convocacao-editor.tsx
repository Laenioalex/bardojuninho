"use client";
import { useState, useTransition } from "react";
import { Check, Copy, Loader2, MessageCircle, X, Clock } from "lucide-react";
import { convocar, marcarResposta } from "@/app/admin/actions";
import { Aviso } from "./form-acao";
import type { Estado } from "@/lib/form";
import { linkWhatsapp, POSICAO_NOME } from "@/lib/format";
import { textoConvocacaoIndividual, textoGrupo } from "@/lib/textos";

type J = { id: number; nome: string; numero: number | null; posicao: string | null; whatsapp: string | null; ativo: boolean; aviso?: string };
type P = { jogadorId: number; convocado: boolean; resposta: "pendente" | "confirmado" | "recusou"; token: string };

type Props = {
  partidaId: number;
  jogadores: J[];
  participacoes: P[];
  info: { clube: string; adversario: string; dataHora: string; mando: "casa" | "fora" | "neutro"; local: string | null; mapsUrl: string | null; competicao: string | null };
  siteUrl: string;
  aberta: boolean;
};

export function ConvocacaoEditor({ partidaId, jogadores, participacoes, info, siteUrl, aberta }: Props) {
  const convocadosIniciais = participacoes.filter((p) => p.convocado).map((p) => p.jogadorId);
  const [sel, setSel] = useState(new Set(convocadosIniciais));
  const [estado, setEstado] = useState<Estado>();
  const [pendente, iniciar] = useTransition();
  const [copiado, setCopiado] = useState(false);

  const ativos = jogadores.filter((j) => j.ativo);
  const convocados = participacoes.filter((p) => p.convocado);
  const mapaJ = new Map(jogadores.map((j) => [j.id, j]));
  const alterado = sel.size !== convocadosIniciais.length || convocadosIniciais.some((id) => !sel.has(id));

  const toggle = (id: number) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const confirmados = convocados.filter((p) => p.resposta === "confirmado").map((p) => mapaJ.get(p.jogadorId)?.nome ?? "?");
  const semResposta = convocados.filter((p) => p.resposta === "pendente").map((p) => mapaJ.get(p.jogadorId)?.nome ?? "?");
  const textoGrupoPronto = textoGrupo(info, confirmados, semResposta, `${siteUrl}/time/jogos/${partidaId}`);

  return (
    <div className="space-y-6">
      <section className="card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold uppercase">Convocar <span className="text-gold">({sel.size})</span></h3>
          <div className="flex gap-3 text-xs">
            <button type="button" className="text-gold hover:underline" onClick={() => setSel(new Set(ativos.filter((j) => !j.aviso).map((j) => j.id)))}>Todos ativos</button>
            <button type="button" className="text-muted hover:text-text" onClick={() => setSel(new Set())}>Nenhum</button>
          </div>
        </div>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {ativos.map((j) => (
            <label key={j.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm normal-case tracking-normal transition-colors ${sel.has(j.id) ? "border-gold/60 bg-gold/10 text-text" : "border-line text-muted"}`}>
              <input type="checkbox" checked={sel.has(j.id)} onChange={() => toggle(j.id)} />
              <span className="w-6 text-right font-display font-bold">{j.numero ?? ""}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{j.nome}</span>
              {j.aviso && <span className="chip border-loss/50 py-0 text-[10px] text-loss">{j.aviso}</span>}
              <span className="text-[11px]">{j.posicao ? POSICAO_NOME[j.posicao] : ""}</span>
            </label>
          ))}
        </div>
        <div className="mt-4 space-y-2">
          <Aviso estado={estado} />
          <button
            type="button"
            disabled={pendente || !alterado}
            onClick={() => iniciar(async () => setEstado(await convocar(partidaId, [...sel])))}
            className="btn-primary w-full"
          >
            {pendente && <Loader2 className="size-4 animate-spin" />} Salvar convocação
          </button>
        </div>
      </section>

      {convocados.length > 0 && (
        <section className="card p-4">
          <h3 className="mb-1 font-display text-lg font-bold uppercase">Respostas</h3>
          <p className="mb-3 text-xs text-muted">
            Mande o link individual pelo WhatsApp: cada jogador confirma sem precisar de senha. Você também pode marcar a resposta manualmente.
          </p>
          <div className="divide-y divide-line">
            {convocados.map((p) => {
              const j = mapaJ.get(p.jogadorId);
              if (!j) return null;
              const link = `${siteUrl}/confirmar/${p.token}`;
              const msg = textoConvocacaoIndividual(info, j.nome.split(" ")[0], link);
              const botao = (r: P["resposta"], Icone: typeof Check, cor: string, rotulo: string) => (
                <button
                  type="button"
                  title={rotulo}
                  aria-label={`${rotulo}: ${j.nome}`}
                  disabled={!aberta}
                  onClick={() => iniciar(() => marcarResposta(partidaId, j.id, r))}
                  className={`grid size-8 place-items-center rounded-lg border ${p.resposta === r ? cor : "border-line text-muted hover:text-text"}`}
                >
                  <Icone className="size-4" />
                </button>
              );
              return (
                <div key={p.jogadorId} className="flex items-center gap-2 py-2">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{j.nome}</span>
                  <div className="flex gap-1">
                    {botao("confirmado", Check, "border-win bg-win/15 text-win", "Confirmado")}
                    {botao("pendente", Clock, "border-muted bg-surface-2 text-text", "Sem resposta")}
                    {botao("recusou", X, "border-loss bg-loss/15 text-loss", "Não vai")}
                  </div>
                  {aberta && (
                    <a
                      href={linkWhatsapp(j.whatsapp, msg)}
                      target="_blank"
                      rel="noreferrer"
                      className={`btn-ghost px-2.5 py-1.5 text-xs ${j.whatsapp ? "" : "opacity-60"}`}
                      title={j.whatsapp ? "Enviar convocação no WhatsApp" : "Sem WhatsApp cadastrado: escolha o contato no app"}
                    >
                      <MessageCircle className="size-4 text-win" /> <span className="hidden sm:inline">Enviar</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {convocados.length > 0 && (
        <section className="card space-y-3 p-4">
          <h3 className="font-display text-lg font-bold uppercase">Mensagem para o grupo</h3>
          <pre className="whitespace-pre-wrap rounded-lg bg-bg p-3 font-sans text-sm text-text/90">{textoGrupoPronto}</pre>
          <div className="flex flex-wrap gap-2">
            <a href={linkWhatsapp(null, textoGrupoPronto)} target="_blank" rel="noreferrer" className="btn bg-win text-black hover:bg-win/90">
              <MessageCircle className="size-4" /> Enviar no WhatsApp
            </a>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                navigator.clipboard.writeText(textoGrupoPronto);
                setCopiado(true);
                setTimeout(() => setCopiado(false), 2000);
              }}
            >
              {copiado ? <Check className="size-4" /> : <Copy className="size-4" />} {copiado ? "Copiado" : "Copiar"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
