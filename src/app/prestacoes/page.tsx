import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { publishedStatements } from "../../lib/statements";

export default async function StatementsPage() {
  const reports = await publishedStatements(await headers());
  if (!reports) redirect("/entrar");
  return (
    <main className="container identity-page">
      <Link href="/conta">Minha conta</Link>
      <h1>Prestações publicadas</h1>
      {reports.length === 0 && <p>Nenhuma prestação disponível para sua conta.</p>}
      <ul>{reports.map((report)=><li key={report.id}>
        <Link href={`/prestacoes/${report.id}`}>{report.start.split("-").reverse().join("/")} a {report.end.split("-").reverse().join("/")} · versão {report.version}</Link>
      </li>)}</ul>
    </main>
  );
}
