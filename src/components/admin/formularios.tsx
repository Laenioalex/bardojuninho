import Link from "next/link";
import type { Adversario, Jogador, Local, Partida, Competicao } from "@/lib/db/schema";
import { POSICOES } from "@/lib/db/schema";
import { POSICAO_NOME, paraInputDataHora } from "@/lib/format";
import { salvarAdversario, salvarJogador, salvarLocal, salvarPartida } from "@/app/admin/actions";
import { Campo, Enviar, FormAcao } from "./form-acao";
import { ImagemInput } from "./imagem-input";

export function TituloAdmin({ titulo, voltar, children }: { titulo: string; voltar?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {voltar && <Link href={voltar} className="text-xs text-muted hover:text-text">← Voltar</Link>}
        <h1 className="text-3xl font-extrabold">{titulo}</h1>
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </div>
  );
}

const grade = "grid gap-4 sm:grid-cols-2";

export function FormJogador({ j }: { j?: Jogador }) {
  return (
    <FormAcao action={salvarJogador} className="card space-y-5 p-5">
      {j && <input type="hidden" name="id" value={j.id} />}
      <ImagemInput atualId={j?.fotoId} />
      <div className={grade}>
        <Campo label="Nome completo *"><input name="nome" defaultValue={j?.nome} required maxLength={120} /></Campo>
        <Campo label="Apelido" dica="Como aparece no site, se preenchido."><input name="apelido" defaultValue={j?.apelido ?? ""} maxLength={60} /></Campo>
        <Campo label="Nº da camisa"><input name="numero" type="number" min={0} max={999} defaultValue={j?.numero ?? ""} /></Campo>
        <Campo label="Posição">
          <select name="posicao" defaultValue={j?.posicao ?? ""}>
            <option value="">A definir</option>
            {POSICOES.map((p) => <option key={p} value={p}>{POSICAO_NOME[p]}</option>)}
          </select>
        </Campo>
        <Campo label="WhatsApp" dica="Com DDD. Usado para mandar a convocação."><input name="whatsapp" type="tel" inputMode="tel" defaultValue={j?.whatsapp ?? ""} placeholder="(51) 99999-9999" /></Campo>
        <Campo label="Nascimento"><input name="nascimento" type="date" defaultValue={j?.nascimento ?? ""} /></Campo>
        <Campo label="No clube desde"><input name="desde" type="date" defaultValue={j?.desde ?? ""} /></Campo>
        <Campo label="Situação">
          <span className="flex h-[42px] items-center gap-2 text-sm normal-case tracking-normal text-text">
            <input type="checkbox" name="ativo" defaultChecked={j ? j.ativo : true} /> Atleta ativo no elenco
          </span>
        </Campo>
      </div>
      <Campo label="Observações (só admins veem)"><textarea name="obs" rows={2} defaultValue={j?.obs ?? ""} /></Campo>
      <div className="flex gap-2">
        <Enviar />
        <Link href="/admin/jogadores" className="btn-ghost">Cancelar</Link>
      </div>
    </FormAcao>
  );
}

export function FormAdversario({ a, locais, voltar }: { a?: Adversario; locais: Local[]; voltar?: string }) {
  return (
    <FormAcao action={salvarAdversario} className="card space-y-5 p-5">
      {a && <input type="hidden" name="id" value={a.id} />}
      {voltar && <input type="hidden" name="voltar" value={voltar} />}
      <ImagemInput atualId={a?.escudoId} redondo={false} rotulo="Escudo" />
      <div className={grade}>
        <Campo label="Nome do time *" className="sm:col-span-2"><input name="nome" defaultValue={a?.nome} required maxLength={120} /></Campo>
        <Campo label="Bairro"><input name="bairro" defaultValue={a?.bairro ?? ""} /></Campo>
        <Campo label="Cidade"><input name="cidade" defaultValue={a?.cidade ?? ""} /></Campo>
        <Campo label="Responsável / contato"><input name="contatoNome" defaultValue={a?.contatoNome ?? ""} /></Campo>
        <Campo label="WhatsApp do contato"><input name="contatoWhatsapp" type="tel" defaultValue={a?.contatoWhatsapp ?? ""} /></Campo>
        <Campo label="Campo onde mandam os jogos" className="sm:col-span-2" dica="Sugerido automaticamente quando você marcar jogo fora contra eles.">
          <select name="localId" defaultValue={a?.localId ?? ""}>
            <option value="">—</option>
            {locais.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
          </select>
        </Campo>
      </div>
      <Campo label="Observações"><textarea name="obs" rows={2} defaultValue={a?.obs ?? ""} /></Campo>
      <div className="flex gap-2">
        <Enviar />
        <Link href={voltar ?? "/admin/adversarios"} className="btn-ghost">Cancelar</Link>
      </div>
    </FormAcao>
  );
}

export function FormLocal({ l }: { l?: Local }) {
  return (
    <FormAcao action={salvarLocal} className="card space-y-5 p-5">
      {l && <input type="hidden" name="id" value={l.id} />}
      <div className={grade}>
        <Campo label="Nome do local *" className="sm:col-span-2"><input name="nome" defaultValue={l?.nome} required placeholder="Ex.: Campo do Juninho" /></Campo>
        <Campo label="Endereço" className="sm:col-span-2"><input name="endereco" defaultValue={l?.endereco ?? ""} /></Campo>
        <Campo label="Bairro"><input name="bairro" defaultValue={l?.bairro ?? ""} /></Campo>
        <Campo label="Cidade"><input name="cidade" defaultValue={l?.cidade ?? ""} /></Campo>
        <Campo label="Link do Google Maps" className="sm:col-span-2" dica="No Maps: Compartilhar → Copiar link."><input name="mapsUrl" type="url" defaultValue={l?.mapsUrl ?? ""} placeholder="https://maps.app.goo.gl/..." /></Campo>
        <Campo label="Tipo de campo">
          <select name="tipoCampo" defaultValue={l?.tipoCampo ?? ""}>
            <option value="">—</option>
            {["Campo (grama natural)", "Campo (sintético)", "Society", "Futsal", "Várzea / terra"].map((t) => <option key={t}>{t}</option>)}
          </select>
        </Campo>
      </div>
      <Campo label="Observações"><textarea name="obs" rows={2} defaultValue={l?.obs ?? ""} placeholder="Vestiário, estacionamento, valor do aluguel..." /></Campo>
      <div className="flex gap-2">
        <Enviar />
        <Link href="/admin/locais" className="btn-ghost">Cancelar</Link>
      </div>
    </FormAcao>
  );
}

export function FormPartida({
  p,
  adversarios,
  locais,
  competicoes,
  adversarioInicial,
}: {
  p?: Partida;
  adversarios: Adversario[];
  locais: Local[];
  competicoes: Competicao[];
  adversarioInicial?: number;
}) {
  return (
    <FormAcao action={salvarPartida} className="card space-y-5 p-5">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className={grade}>
        <Campo label="Data e hora *"><input name="dataHora" type="datetime-local" required defaultValue={paraInputDataHora(p?.dataHora)} /></Campo>
        <Campo label="Adversário *" dica="Time novo? Cadastre pelo link abaixo.">
          <select name="adversarioId" required defaultValue={p?.adversarioId ?? adversarioInicial ?? ""}>
            <option value="">Selecione…</option>
            {adversarios.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </Campo>
        <Campo label="Mando">
          <select name="mando" defaultValue={p?.mando ?? "casa"}>
            <option value="casa">Em casa (mandante)</option>
            <option value="fora">Fora (visitante)</option>
            <option value="neutro">Campo neutro</option>
          </select>
        </Campo>
        <Campo label="Local" dica="Em branco + jogo fora = usa o campo do adversário.">
          <select name="localId" defaultValue={p?.localId ?? ""}>
            <option value="">—</option>
            {locais.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
          </select>
        </Campo>
        <Campo label="Competição">
          <select name="competicaoId" defaultValue={p?.competicaoId ?? ""}>
            <option value="">Amistoso</option>
            {competicoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </Campo>
        <Campo label="Árbitro"><input name="arbitro" defaultValue={p?.arbitro ?? ""} /></Campo>
        {p && (
          <Campo label="Situação">
            <select name="status" defaultValue={p.status}>
              <option value="agendada">Agendada</option>
              <option value="finalizada">Finalizada</option>
              <option value="cancelada">Cancelada</option>
            </select>
          </Campo>
        )}
      </div>
      <Campo label="Observações internas"><textarea name="obs" rows={2} defaultValue={p?.obs ?? ""} /></Campo>
      <div className="flex flex-wrap items-center gap-3">
        <Enviar>{p ? "Salvar alterações" : "Agendar partida"}</Enviar>
        <Link href={`/admin/adversarios/novo?voltar=${encodeURIComponent(p ? `/admin/partidas/${p.id}` : "/admin/partidas/nova")}`} className="text-sm text-gold hover:underline">
          + Cadastrar novo adversário
        </Link>
      </div>
    </FormAcao>
  );
}
