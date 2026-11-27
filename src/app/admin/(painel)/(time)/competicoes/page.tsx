import { TituloAdmin } from "@/components/admin/formularios";
import { Campo, Enviar, FormAcao } from "@/components/admin/form-acao";
import { BotaoExcluir } from "@/components/admin/botao-excluir";
import { salvarCompeticao, excluirCompeticao } from "@/app/admin/actions";
import { todasCompeticoes } from "@/lib/queries";

export const metadata = { title: "Competições" };

const TIPOS = { amistoso: "Amistoso", campeonato: "Campeonato", copa: "Copa / mata-mata", festival: "Festival / torneio" };

export default async function Competicoes() {
  const cs = await todasCompeticoes();
  return (
    <div className="space-y-6">
      <TituloAdmin titulo="Competições" />
      <p className="text-sm text-muted">Jogos sem competição contam como amistosos. Crie competições para campeonatos, copas e festivais.</p>
      <FormAcao action={salvarCompeticao} limparAoSalvar className="card grid gap-3 p-4 sm:grid-cols-[1fr_200px_auto] sm:items-end">
        <Campo label="Nova competição"><input name="nome" required placeholder="Ex.: Copa Várzea 2026" /></Campo>
        <Campo label="Tipo">
          <select name="tipo" defaultValue="campeonato">
            {Object.entries(TIPOS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Campo>
        <Enviar>Adicionar</Enviar>
      </FormAcao>
      <div className="card divide-y divide-line">
        {cs.length === 0 && <p className="p-4 text-sm text-muted">Nenhuma competição cadastrada.</p>}
        {cs.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-3 p-3">
            <div>
              <div className="font-semibold">{c.nome}</div>
              <div className="text-xs text-muted">{TIPOS[c.tipo]}</div>
            </div>
            <BotaoExcluir acao={excluirCompeticao.bind(null, c.id)} pergunta={`Excluir ${c.nome}? Os jogos viram amistosos.`} rotulo="" />
          </div>
        ))}
      </div>
    </div>
  );
}
