import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { readStatement } from "../../../lib/statements";
import { brl } from "../../../lib/finance";
import { PrintStatement } from "../print-button";

export default async function StatementPage({ params }: { params:Promise<{id:string}> }) {
  const { id } = await params;
  const statement = await readStatement(await headers(),id);
  if (!statement) notFound();
  const data = statement.snapshot;
  const totals = data.totals;
  return (
    <main className="container identity-page">
      <span className="print-control"><Link href={statement.internal ? "/financeiro/prestacoes" : "/prestacoes"}>Voltar às prestações</Link></span>
      <h1>Prestação de contas</h1>
      <h2>{data.club}</h2>
      <p>Documento confidencial. Acesso restrito aos destinatários autorizados.</p>
      <p>{data.start.split("-").reverse().join("/")} a {data.end.split("-").reverse().join("/")} · Base {data.basis} · versão {statement.version}</p>
      <p>{statement.published_at ? `Publicada em ${statement.published_at.toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})}` : statement.approved_by ? "Aprovada para publicação" : "Em revisão"}</p>
      <p>Saldo inicial {brl(totals.initial)} · saldo final {brl(totals.final)}</p>
      <p>Recebimentos {brl(totals.receipts)} · pagamentos {brl(totals.payments)} · efeito dos estornos {brl(totals.reversals)}</p>
      <p>Transferências de entrada {brl(totals.transfer_in)} · de saída {brl(totals.transfer_out)}</p>
      <div className="ranking-table">
        <table>
          <thead><tr><th scope="col">Conta</th><th scope="col">Inicial</th><th scope="col">Entradas</th><th scope="col">Saídas</th><th scope="col">Estornos</th><th scope="col">Transf. entrada</th><th scope="col">Transf. saída</th><th scope="col">Final</th></tr></thead>
          <tbody>{data.accounts.map((account,index)=><tr key={index}>
            <th scope="row">{account.name}</th><td>{brl(account.initial)}</td><td>{brl(account.receipts)}</td>
            <td>{brl(account.payments)}</td><td>{brl(account.reversals)}</td><td>{brl(account.transfer_in)}</td>
            <td>{brl(account.transfer_out)}</td><td>{brl(account.final)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {statement.internal && (
        <>
          <p>Observação interna — {statement.reason}</p>
          <p>Responsável pela preparação {statement.created_by}</p>
          {statement.approved_by && <p>Aprovador {statement.approved_by}</p>}
          <p>{data.readers.length} destinatários selecionados para esta versão.</p>
          <ul>{data.readers.map((reader)=><li key={reader}>{reader}</li>)}</ul>
        </>
      )}
      <p className="statement-checksum">SHA-256 {statement.checksum}</p>
      <PrintStatement />
    </main>
  );
}
