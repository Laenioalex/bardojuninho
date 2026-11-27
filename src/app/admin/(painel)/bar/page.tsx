import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { lerConfig } from "@/lib/config";
import { NOME_DIA, lerHorarios } from "@/lib/bar";
import { Campo, Enviar, FormAcao } from "@/components/admin/form-acao";
import { salvarInfoBar } from "./actions";

export default async function InfoBar() {
  const cfg = await lerConfig();
  const h = lerHorarios(cfg.bar_horarios);
  const ordem = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"] as const;

  return (
    <FormAcao action={salvarInfoBar} className="space-y-6">
      <section className="card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Apresentação</h2>
          <Link href="/" target="_blank" className="btn-ghost px-3 py-1.5 text-xs"><ExternalLink className="size-3.5" /> Ver site</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Nome do bar *"><input name="bar_nome" required defaultValue={cfg.bar_nome} /></Campo>
          <Campo label="Frase de efeito" dica="Aparece em destaque no topo do site."><input name="bar_slogan" defaultValue={cfg.bar_slogan} maxLength={200} /></Campo>
        </div>
        <Campo label="Sobre o bar"><textarea name="bar_sobre" rows={3} defaultValue={cfg.bar_sobre} maxLength={1500} /></Campo>
        <Campo label="Texto da página de reservas" dica="Explique como reservar: mesas, sinuca, bocha, aniversários.">
          <textarea name="bar_eventos" rows={3} defaultValue={cfg.bar_eventos} maxLength={1500} />
        </Campo>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-xl font-bold">Endereço e contato</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Rua e número" className="sm:col-span-2"><input name="bar_endereco" defaultValue={cfg.bar_endereco} /></Campo>
          <Campo label="Bairro"><input name="bar_bairro" defaultValue={cfg.bar_bairro} /></Campo>
          <Campo label="Cidade"><input name="bar_cidade" defaultValue={cfg.bar_cidade} /></Campo>
          <Campo label="WhatsApp do bar" dica="Com DDD. Liga os botões “Chamar no WhatsApp”, “Perguntar” e as reservas.">
            <input name="bar_whatsapp" type="tel" defaultValue={cfg.bar_whatsapp} placeholder="(48) 99999-9999" />
          </Campo>
          <Campo label="Instagram"><input name="bar_instagram" defaultValue={cfg.bar_instagram} placeholder="@bardojuninho" /></Campo>
          <Campo label="Link do Google Maps (opcional)" className="sm:col-span-2" dica="Se vazio, o botão “Como chegar” busca pelo endereço acima.">
            <input name="bar_maps_url" type="url" defaultValue={cfg.bar_maps_url} placeholder="https://maps.app.goo.gl/..." />
          </Campo>
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-xl font-bold">Horário de funcionamento</h2>
        <p className="text-xs text-muted">Se fechar depois da meia-noite, é só colocar o horário de fechamento (ex.: 02:00). O site mostra “Aberto agora” sozinho.</p>
        <div className="divide-y divide-line">
          {ordem.map((d) => {
            const t = h[d];
            return (
              <div key={d} className="flex flex-wrap items-center gap-3 py-2.5">
                <label className="flex w-32 items-center gap-2 text-sm font-semibold normal-case tracking-normal text-text">
                  <input type="checkbox" name={`${d}_aberto`} defaultChecked={!!t} /> {NOME_DIA[d]}
                </label>
                <input type="time" name={`${d}_abre`} defaultValue={t?.abre ?? "18:00"} className="w-32" aria-label={`${NOME_DIA[d]}: abre`} />
                <span className="text-muted">até</span>
                <input type="time" name={`${d}_fecha`} defaultValue={t?.fecha ?? "23:00"} className="w-32" aria-label={`${NOME_DIA[d]}: fecha`} />
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted">Dias desmarcados aparecem como “Fechado”.</p>
      </section>

      <div className="sticky bottom-20 z-20 lg:bottom-4">
        <Enviar className="btn-primary w-full py-3.5 text-base shadow-xl shadow-black/50">Salvar informações do bar</Enviar>
      </div>
    </FormAcao>
  );
}
