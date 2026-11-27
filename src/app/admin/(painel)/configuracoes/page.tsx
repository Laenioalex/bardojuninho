import { asc, desc, eq } from "drizzle-orm";
import { LogOut, ShieldCheck } from "lucide-react";
import { db, schema } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { lerConfig } from "@/lib/config";
import { TituloAdmin } from "@/components/admin/formularios";
import { Campo, Enviar, FormAcao } from "@/components/admin/form-acao";
import { alternarAdmin, criarAdmin, sairDeTodos, salvarConfig, trocarSenha } from "@/app/admin/actions";
import { SENHA_MINIMA } from "@/lib/seguranca";
import { dataBR } from "@/lib/format";

const NOME_PAPEL = { admin: "Administrador geral", bar: "Administrador do bar", editor: "Editor do time" } as const;

/** "Chrome no Android", "Safari no iPhone"... a partir do user-agent. */
function aparelho(ua: string | null) {
  if (!ua) return "?";
  const so = /iPhone|iPad/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "outro";
  const nav = ua.includes("Edg/") ? "Edge" : ua.includes("Chrome/") ? "Chrome" : ua.includes("Firefox/") ? "Firefox" : ua.includes("Safari/") ? "Safari" : "navegador";
  return `${nav} no ${so}`;
}

export const metadata = { title: "Configurações" };

const MODELO_ESTATUTO = `# Regimento Interno

## 1. Mensalidade
- Valor: **R$ 00,00** por mês
- Vencimento: dia **10**

## 2. Disciplina
- 3 cartões amarelos = 1 jogo de suspensão
- Cartão vermelho = suspensão no jogo seguinte

## 3. Convocação
- Confirme presença pelo link até o dia do jogo`;

export default async function Configuracoes() {
  const eu = await exigirAdmin();
  const cfg = await lerConfig();
  const admins = eu.papel === "admin" ? await db.select().from(schema.admins).orderBy(asc(schema.admins.nome)) : [];
  // admin vê os acessos de todo mundo; editor vê só os da própria conta
  const acessos = await db
    .select()
    .from(schema.acessosAdmin)
    .where(eu.papel === "admin" ? undefined : eq(schema.acessosAdmin.adminId, eu.id))
    .orderBy(desc(schema.acessosAdmin.id))
    .limit(15);

  return (
    <div className="space-y-8">
      <TituloAdmin titulo="Configurações" />

      {eu.papel === "admin" && (
        <>
          <section>
            <h2 className="mb-3 text-xl font-bold">Clube</h2>
            <FormAcao action={salvarConfig} className="card space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Nome completo"><input name="nome_clube" defaultValue={cfg.nome_clube} /></Campo>
                <Campo label="Nome curto" dica="Usado nos placares e no topo do site."><input name="nome_curto" defaultValue={cfg.nome_curto} /></Campo>
                <Campo label="Slogan"><input name="slogan" defaultValue={cfg.slogan} /></Campo>
                <Campo label="Cidade"><input name="cidade" defaultValue={cfg.cidade} /></Campo>
                <Campo label="Instagram"><input name="instagram" defaultValue={cfg.instagram} placeholder="@bardojuninhofc" /></Campo>
                <Campo label="Ano de fundação"><input name="ano_fundacao" defaultValue={cfg.ano_fundacao} inputMode="numeric" /></Campo>
                <Campo label="Amarelos para suspensão" dica="Usado nos alertas de pendurados e suspensos.">
                  <input name="limite_amarelos" type="number" min={1} max={10} defaultValue={cfg.limite_amarelos} />
                </Campo>
              </div>
              <Enviar />
            </FormAcao>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold">Financeiro</h2>
            <FormAcao action={salvarConfig} className="card space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <Campo label="Valor da mensalidade (R$)" dica="Usado ao gerar as mensalidades do mês.">
                  <input name="valor_mensalidade" inputMode="decimal" defaultValue={cfg.valor_mensalidade} />
                </Campo>
                <Campo label="Dia do vencimento" dica="Depois deste dia a mensalidade fica “atrasada”.">
                  <input name="dia_vencimento" type="number" min={1} max={28} defaultValue={cfg.dia_vencimento} />
                </Campo>
                <Campo label="Chave PIX" dica="Vai na mensagem de cobrança do WhatsApp.">
                  <input name="chave_pix" defaultValue={cfg.chave_pix} />
                </Campo>
              </div>
              <Enviar />
            </FormAcao>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold">Estatuto</h2>
            <FormAcao action={salvarConfig} className="card space-y-3 p-5">
              <p className="text-xs text-muted">
                Use <code className="text-gold"># Título</code>, <code className="text-gold">## Seção</code>, <code className="text-gold">- item</code> e{" "}
                <code className="text-gold">**negrito**</code>. Aparece na página pública “Estatuto”.
              </p>
              <textarea name="estatuto" rows={16} defaultValue={cfg.estatuto || MODELO_ESTATUTO} className="font-mono text-xs" />
              <Enviar>Publicar estatuto</Enviar>
            </FormAcao>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold">Quem pode administrar</h2>
            <div className="card divide-y divide-line">
              {admins.map((a) => (
                <div key={a.id} className={`flex items-center justify-between gap-3 p-3 ${a.ativo ? "" : "opacity-50"}`}>
                  <div>
                    <div className="font-semibold">{a.nome} {a.id === eu.id && <span className="text-xs text-muted">(você)</span>}</div>
                    <div className="text-xs text-muted">{a.email} · {NOME_PAPEL[a.papel]}</div>
                  </div>
                  {a.id !== eu.id && (
                    <form action={alternarAdmin.bind(null, a.id)}>
                      <button className="btn-ghost px-3 py-1.5 text-xs">{a.ativo ? "Desativar" : "Reativar"}</button>
                    </form>
                  )}
                </div>
              ))}
            </div>
            <FormAcao action={criarAdmin} limparAoSalvar className="card mt-3 grid gap-3 p-4 sm:grid-cols-2">
              <Campo label="Nome"><input name="nome" required /></Campo>
              <Campo label="E-mail"><input name="email" type="email" required /></Campo>
              <Campo label="Senha inicial" dica={`Mínimo ${SENHA_MINIMA} caracteres. Peça para trocar no primeiro acesso.`}><input name="senha" type="password" minLength={SENHA_MINIMA} required autoComplete="new-password" /></Campo>
              <Campo label="Papel">
                <select name="papel" defaultValue="bar">
                  <option value="bar">Administrador do bar: cardápio, preços, fotos e horários</option>
                  <option value="editor">Editor do time: súmulas, jogadores e partidas</option>
                  <option value="admin">Administrador geral: tudo, inclusive acessos e financeiro</option>
                </select>
              </Campo>
              <div className="sm:col-span-2"><Enviar>Criar acesso</Enviar></div>
            </FormAcao>
          </section>
        </>
      )}

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold"><ShieldCheck className="size-5 text-win" /> Segurança</h2>
        <div className="space-y-4">
          <FormAcao action={trocarSenha} limparAoSalvar className="card grid gap-3 p-4 sm:grid-cols-3 sm:items-end">
            <h3 className="font-semibold sm:col-span-3">Trocar minha senha</h3>
            <Campo label="Senha atual"><input name="atual" type="password" required autoComplete="current-password" /></Campo>
            <Campo label="Nova senha" dica={`Mínimo ${SENHA_MINIMA} caracteres. Uma frase é ótima: “espetinho-de-sabado-48”.`}>
              <input name="senha" type="password" minLength={SENHA_MINIMA} required autoComplete="new-password" />
            </Campo>
            <Campo label="Confirmar nova senha"><input name="confirmar" type="password" minLength={SENHA_MINIMA} required autoComplete="new-password" /></Campo>
            <div className="sm:col-span-3"><Enviar>Trocar senha</Enviar></div>
          </FormAcao>

          <div className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold">Últimos acessos{eu.papel === "admin" ? " ao painel" : " da sua conta"}</h3>
                <p className="text-xs text-muted">
                  Tentativas erradas aparecem em vermelho. Depois de 5 erros seguidos na mesma conta, o login fica bloqueado por 15 minutos.
                </p>
              </div>
              <form action={sairDeTodos}>
                <button className="btn-danger px-3 py-1.5 text-xs" title="Use se perdeu o celular ou acha que alguém entrou na sua conta">
                  <LogOut className="size-3.5" /> Desconectar todos os aparelhos
                </button>
              </form>
            </div>
            <ul className="mt-3 divide-y divide-line text-sm">
              {acessos.length === 0 && <li className="py-2 text-muted">Nenhum acesso registrado ainda.</li>}
              {acessos.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2">
                  <span className={`chip py-0 ${a.sucesso ? "border-win/40 text-win" : "border-loss/50 text-loss"}`}>{a.sucesso ? "entrou" : "falhou"}</span>
                  <span className="font-mono text-xs text-muted">{dataBR(a.criadoEm)} {a.criadoEm.slice(11, 16)}</span>
                  <span className="truncate">{a.email}</span>
                  <span className="ml-auto truncate text-xs text-muted" title={a.userAgent ?? ""}>
                    {a.ip} · {aparelho(a.userAgent)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
