"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { linkWhatsapp } from "@/lib/format";

const ESPACOS = ["Mesa", "Mesa de sinuca", "Cancha de bocha"];

/** Monta o pedido de reserva e abre o WhatsApp do bar. Nada é gravado no servidor. */
export function FormReserva({ whatsapp, nomeBar, categorias }: { whatsapp: string; nomeBar: string; categorias: string[] }) {
  const [erro, setErro] = useState("");
  const [espacos, setEspacos] = useState<string[]>(["Mesa"]);
  const [comida, setComida] = useState<string[]>([]);

  const alternar = (lista: string[], set: (v: string[]) => void, item: string) =>
    set(lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nome = String(fd.get("nome") ?? "").trim();
    const data = String(fd.get("data") ?? "");
    const pessoas = String(fd.get("pessoas") ?? "");
    if (!nome || !data || !pessoas) return setErro("Preencha nome, data e número de pessoas.");
    const [a, m, d] = data.split("-");
    const linhas = [
      `Oi, ${nomeBar}! Quero fazer uma reserva 🍻`,
      "",
      `*Nome:* ${nome}`,
      `*Motivo:* ${fd.get("motivo")}`,
      `*Data:* ${d}/${m}/${a}${fd.get("horario") ? ` a partir das ${fd.get("horario")}` : ""}`,
      `*Pessoas:* ${pessoas}`,
      espacos.length ? `*Quero reservar:* ${espacos.join(", ")}` : "",
      comida.length ? `*Já quero deixar encomendado:* ${comida.join(", ")}` : "",
      fd.get("obs") ? `\n${fd.get("obs")}` : "",
    ].filter((l) => l !== "");
    window.open(linkWhatsapp(whatsapp, linhas.join("\n")), "_blank", "noopener");
  }

  if (!whatsapp)
    return <div className="card p-6 text-sm text-muted">As reservas pelo site estarão disponíveis em breve. Passe no bar para combinar!</div>;

  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm transition-colors ${on ? "border-gold bg-gold/15 text-gold" : "border-line text-muted hover:text-text"}`;

  return (
    <form onSubmit={enviar} className="card faixa space-y-4 p-6">
      <h2 className="text-2xl font-bold">Faça sua reserva</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="nome">Seu nome *</label>
          <input id="nome" name="nome" required autoComplete="name" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="motivo">Motivo</label>
          <select id="motivo" name="motivo" defaultValue="Encontro com os amigos">
            {["Encontro com os amigos", "Aniversário", "Confraternização", "Jogo de sinuca / bocha", "Assistir jogo de futebol", "Outro"].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pessoas">Nº de pessoas *</label>
          <input id="pessoas" name="pessoas" type="number" min={1} max={500} required inputMode="numeric" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="data">Data *</label>
          <input id="data" name="data" type="date" required />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="horario">A partir de que horas?</label>
          <input id="horario" name="horario" type="time" />
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium uppercase tracking-wider text-muted">O que quer reservar?</legend>
        <div className="flex flex-wrap gap-2">
          {ESPACOS.map((e) => (
            <button key={e} type="button" aria-pressed={espacos.includes(e)} onClick={() => alternar(espacos, setEspacos, e)} className={chip(espacos.includes(e))}>
              {e}
            </button>
          ))}
        </div>
      </fieldset>
      {categorias.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium uppercase tracking-wider text-muted">Já quer deixar algo encomendado? (opcional)</legend>
          <div className="flex flex-wrap gap-2">
            {categorias.map((c) => (
              <button key={c} type="button" aria-pressed={comida.includes(c)} onClick={() => alternar(comida, setComida, c)} className={chip(comida.includes(c))}>
                {c}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="space-y-1.5">
        <label htmlFor="obs">Algo mais?</label>
        <textarea id="obs" name="obs" rows={3} placeholder="Ex.: vamos trazer bolo, queremos uma mesa perto da sinuca…" />
      </div>
      {erro && <p role="alert" className="text-sm text-loss">{erro}</p>}
      <button className="btn w-full bg-win py-3.5 text-base text-black hover:bg-win/90">
        <MessageCircle className="size-5" /> Enviar reserva pelo WhatsApp
      </button>
      <p className="text-center text-xs text-muted">Abre o WhatsApp com a mensagem pronta. A reserva é confirmada pelo bar. Nenhum dado fica salvo no site.</p>
    </form>
  );
}
