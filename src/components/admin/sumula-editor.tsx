"use client";
import { useMemo, useState, useTransition } from "react";
import { Minus, Plus, Trash2, Sparkles, Loader2, Star, Copy, Check } from "lucide-react";
import { salvarSumula, type DadosSumula } from "@/app/admin/actions";
import { Aviso } from "./form-acao";
import type { Estado } from "@/lib/form";
import { cronica, textoResultado } from "@/lib/textos";
import { linkWhatsapp } from "@/lib/format";

type J = { id: number; nome: string; numero: number | null; ativo: boolean };
type Ev = DadosSumula["eventos"][number] & { k: number };

type Props = {
  partidaId: number;
  jogadores: J[];
  inicial: {
    golsPro: number | null;
    golsContra: number | null;
    melhorEmCampoId: number | null;
    resumo: string | null;
    jogaram: number[];
    eventos: DadosSumula["eventos"];
  };
  info: { clube: string; adversario: string; dataHora: string; mando: "casa" | "fora" | "neutro"; local: string | null; competicao: string | null; linkSite: string };
};

let seq = 1;

function Contador({ valor, set, rotulo }: { valor: number; set: (n: number) => void; rotulo: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="max-w-32 truncate text-xs font-semibold uppercase tracking-wider text-muted">{rotulo}</span>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => set(Math.max(0, valor - 1))} className="btn-ghost size-11 p-0" aria-label={`Diminuir ${rotulo}`}><Minus className="size-5" /></button>
        <span className="w-14 text-center font-display text-5xl font-bold tabular-nums">{valor}</span>
        <button type="button" onClick={() => set(Math.min(99, valor + 1))} className="btn-ghost size-11 p-0" aria-label={`Aumentar ${rotulo}`}><Plus className="size-5" /></button>
      </div>
    </div>
  );
}

export function SumulaEditor({ partidaId, jogadores, inicial, info }: Props) {
  const [golsPro, setGolsPro] = useState(inicial.golsPro ?? 0);
  const [golsContra, setGolsContra] = useState(inicial.golsContra ?? 0);
  const [mvp, setMvp] = useState<number | null>(inicial.melhorEmCampoId);
  const [resumo, setResumo] = useState(inicial.resumo ?? "");
  const [jogaram, setJogaram] = useState(new Set(inicial.jogaram));
  const [evs, setEvs] = useState<Ev[]>(inicial.eventos.map((e) => ({ ...e, k: seq++ })));
  const [estado, setEstado] = useState<Estado>();
  const [pendente, iniciar] = useTransition();
  const [copiado, setCopiado] = useState(false);

  const nome = (id: number | null) => jogadores.find((j) => j.id === id)?.nome ?? null;
  // quem jogou primeiro nas listas
  const ordenados = useMemo(
    () => [...jogadores].filter((j) => j.ativo || jogaram.has(j.id)).sort((a, b) => Number(jogaram.has(b.id)) - Number(jogaram.has(a.id)) || a.nome.localeCompare(b.nome)),
    [jogadores, jogaram],
  );
  const gols = evs.filter((e) => e.tipo === "gol");
  const cartoes = evs.filter((e) => e.tipo !== "gol");

  function addGol(golContra = false) {
    setEvs((x) => [...x, { k: seq++, tipo: "gol", jogadorId: null, assistenteId: null, minuto: null, penalti: false, golContra }]);
    if (gols.length + 1 > golsPro) setGolsPro(gols.length + 1);
  }
  function addCartao(tipo: "amarelo" | "vermelho") {
    setEvs((x) => [...x, { k: seq++, tipo, jogadorId: null, assistenteId: null, minuto: null, penalti: false, golContra: false }]);
  }
  function upd(k: number, mud: Partial<Ev>) {
    setEvs((x) => x.map((e) => (e.k === k ? { ...e, ...mud } : e)));
    if (mud.jogadorId) setJogaram((s) => new Set(s).add(mud.jogadorId!));
    if (mud.assistenteId) setJogaram((s) => new Set(s).add(mud.assistenteId!));
  }
  const del = (k: number) => setEvs((x) => x.filter((e) => e.k !== k));
  const toggle = (id: number) =>
    setJogaram((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const golsTexto = gols.map((g) => ({ autor: nome(g.jogadorId), assistente: nome(g.assistenteId), minuto: g.minuto, penalti: g.penalti, golContra: g.golContra }));

  function salvar() {
    setEstado(undefined);
    iniciar(async () => {
      const r = await salvarSumula({
        partidaId,
        golsPro,
        golsContra,
        melhorEmCampoId: mvp,
        resumo: resumo || null,
        jogaram: [...jogaram],
        eventos: evs.map(({ k: _k, ...e }) => e),
      });
      setEstado(r);
    });
  }

  const textoZap = textoResultado(info, golsPro, golsContra, golsTexto, nome(mvp), info.linkSite);
  const selJogador = (valor: number | null, onChange: (v: number | null) => void, placeholder: string, excluir?: number | null) => (
    <select value={valor ?? ""} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} className="min-w-0 flex-1 basis-full py-2 sm:basis-0">
      <option value="">{placeholder}</option>
      {ordenados.filter((j) => j.id !== excluir).map((j) => (
        <option key={j.id} value={j.id}>{j.numero != null ? `${j.numero} · ` : ""}{j.nome}{jogaram.has(j.id) ? "" : " (não marcado)"}</option>
      ))}
    </select>
  );

  return (
    <div className="space-y-6">
      {/* Placar */}
      <section className="card faixa flex flex-wrap items-center justify-center gap-6 p-5 sm:gap-12">
        <Contador valor={golsPro} set={setGolsPro} rotulo={info.clube} />
        <span className="hidden font-display text-2xl font-bold text-muted sm:block">×</span>
        <Contador valor={golsContra} set={setGolsContra} rotulo={info.adversario} />
      </section>

      {/* Quem jogou */}
      <section className="card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold uppercase">Quem jogou <span className="text-gold">({jogaram.size})</span></h3>
          <button type="button" className="text-xs text-muted hover:text-text" onClick={() => setJogaram(new Set())}>Limpar</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {jogadores.filter((j) => j.ativo || jogaram.has(j.id)).map((j) => (
            <button
              key={j.id}
              type="button"
              onClick={() => toggle(j.id)}
              aria-pressed={jogaram.has(j.id)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${jogaram.has(j.id) ? "border-gold bg-gold/15 text-gold" : "border-line text-muted hover:text-text"}`}
            >
              {j.numero != null && <span className="mr-1 opacity-60">{j.numero}</span>}
              {j.nome}
            </button>
          ))}
        </div>
      </section>

      {/* Gols */}
      <section className="card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold uppercase">Gols <span className="text-gold">({gols.length}/{golsPro})</span></h3>
          <div className="flex gap-2">
            <button type="button" onClick={() => addGol()} className="btn-gold px-3 py-2"><Plus className="size-4" /> Gol</button>
            <button type="button" onClick={() => addGol(true)} className="btn-ghost px-3 py-2 text-xs">+ Gol contra deles</button>
          </div>
        </div>
        {gols.length === 0 && <p className="text-sm text-muted">Toque em “+ Gol” para cada gol marcado.</p>}
        <div className="space-y-2">
          {gols.map((g, i) => (
            <div key={g.k} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-2/50 p-2">
              <span className="basis-full font-display text-sm font-bold uppercase text-gold sm:w-6 sm:basis-auto sm:text-center sm:text-base"><span className="sm:hidden">Gol </span>{i + 1}</span>
              {g.golContra ? (
                <span className="min-w-0 flex-1 text-sm text-muted">Gol contra do adversário</span>
              ) : (
                <>
                  {selJogador(g.jogadorId, (v) => upd(g.k, { jogadorId: v }), "Quem marcou?")}
                  {selJogador(g.assistenteId, (v) => upd(g.k, { assistenteId: v }), "Assistência (opcional)", g.jogadorId)}
                </>
              )}
              <input type="number" min={0} max={200} placeholder="min" value={g.minuto ?? ""} onChange={(e) => upd(g.k, { minuto: e.target.value ? Number(e.target.value) : null })} className="w-20 py-2" aria-label="Minuto" />
              {!g.golContra && (
                <label className="flex items-center gap-1 text-[11px] normal-case tracking-normal">
                  <input type="checkbox" checked={g.penalti} onChange={(e) => upd(g.k, { penalti: e.target.checked })} /> pênalti
                </label>
              )}
              <button type="button" onClick={() => del(g.k)} className="btn-ghost px-2 py-2" aria-label="Remover gol"><Trash2 className="size-4 text-loss" /></button>
            </div>
          ))}
        </div>
      </section>

      {/* Cartões */}
      <section className="card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold uppercase">Cartões</h3>
          <div className="flex gap-2">
            <button type="button" onClick={() => addCartao("amarelo")} className="btn-ghost px-3 py-2 text-xs"><span className="h-4 w-3 rounded-sm bg-gold" /> Amarelo</button>
            <button type="button" onClick={() => addCartao("vermelho")} className="btn-ghost px-3 py-2 text-xs"><span className="h-4 w-3 rounded-sm bg-loss" /> Vermelho</button>
          </div>
        </div>
        {cartoes.length === 0 && <p className="text-sm text-muted">Nenhum cartão.</p>}
        <div className="space-y-2">
          {cartoes.map((c) => (
            <div key={c.k} className="flex items-center gap-2 rounded-xl border border-line bg-surface-2/50 p-2">
              <span className={`ml-1 h-5 w-4 shrink-0 rounded-sm ${c.tipo === "amarelo" ? "bg-gold" : "bg-loss"}`} />
              {selJogador(c.jogadorId, (v) => upd(c.k, { jogadorId: v }), "Jogador")}
              <input type="number" min={0} max={200} placeholder="min" value={c.minuto ?? ""} onChange={(e) => upd(c.k, { minuto: e.target.value ? Number(e.target.value) : null })} className="w-20 py-2" aria-label="Minuto" />
              <button type="button" onClick={() => del(c.k)} className="btn-ghost px-2 py-2" aria-label="Remover cartão"><Trash2 className="size-4 text-loss" /></button>
            </div>
          ))}
        </div>
      </section>

      {/* Craque + crônica */}
      <section className="card space-y-4 p-4">
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5"><Star className="size-3.5 text-gold" /> Craque do jogo</label>
          <div className="flex">{selJogador(mvp, setMvp, "— ninguém —")}</div>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label>Crônica (aparece na página do jogo)</label>
            <button type="button" onClick={() => setResumo(cronica(info, golsPro, golsContra, golsTexto, nome(mvp)))} className="flex items-center gap-1 text-xs font-semibold text-gold hover:underline">
              <Sparkles className="size-3.5" /> Escrever automaticamente
            </button>
          </div>
          <textarea rows={4} value={resumo} onChange={(e) => setResumo(e.target.value)} placeholder="Opcional. Toque em “Escrever automaticamente” para gerar a partir da súmula e ajuste à vontade." />
        </div>
      </section>

      <div className="sticky bottom-20 z-20 space-y-2 lg:bottom-4">
        <Aviso estado={estado} />
        <button type="button" onClick={salvar} disabled={pendente} className="btn-primary w-full py-4 text-base shadow-xl shadow-black/50">
          {pendente && <Loader2 className="size-5 animate-spin" />} Salvar súmula e finalizar jogo
        </button>
      </div>

      {estado?.ok && (
        <section className="card space-y-3 p-4">
          <h3 className="font-display text-lg font-bold uppercase">Divulgar resultado</h3>
          <pre className="whitespace-pre-wrap rounded-lg bg-bg p-3 font-sans text-sm text-text/90">{textoZap}</pre>
          <div className="flex flex-wrap gap-2">
            <a href={linkWhatsapp(null, textoZap)} target="_blank" rel="noreferrer" className="btn bg-win text-black hover:bg-win/90">Enviar no WhatsApp</a>
            <button type="button" className="btn-ghost" onClick={() => { navigator.clipboard.writeText(textoZap); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }}>
              {copiado ? <Check className="size-4" /> : <Copy className="size-4" />} {copiado ? "Copiado" : "Copiar"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
