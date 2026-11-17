import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { financeAccess } from "../../../../lib/finance-access";
import { database } from "../../../../lib/db";
import { brl } from "../../../../lib/finance";

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await financeAccess(await headers());
  if (!actor?.verified || !actor.enrolled) notFound();
  const { id } = await params;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) notFound();
  const { rows: [receipt] } = await database().query<{
    description: string; counterparty: string; name: string; kind: string; amount_cents: string;
    day: string; method: string; reversed: boolean;
  }>(`SELECT t.description,t.counterparty,t.kind,a.name,s.amount_cents,s.paid_on::text AS day,s.method,
    EXISTS (SELECT 1 FROM finance_reversal r WHERE r.settlement_id = s.id) AS reversed
    FROM finance_settlement s JOIN finance_title t ON t.id = s.title_id
    JOIN finance_account a ON a.id = s.account_id WHERE s.id = $1`, [id]);
  if (!receipt) notFound();
  return (
    <main className="container identity-page">
      <Link href="/financeiro">Financeiro</Link>
      <h1>Recibo interno</h1>
      <h2>Bar do Juninho FC</h2>
      <p>{receipt.reversed ? "Baixa estornada" : receipt.kind === "receivable" ? "Recebimento registrado" : "Pagamento registrado"}</p>
      <p>{receipt.description} · {receipt.counterparty}</p>
      <p>{brl(receipt.amount_cents)} · {receipt.day.split("-").reverse().join("/")} · {receipt.method}</p>
      <p>Conta {receipt.name}</p>
      <p>Referência {id}</p>
      <p>Documento interno confidencial.</p>
    </main>
  );
}
