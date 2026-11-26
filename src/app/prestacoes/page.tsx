import { MemberFrame } from "../member-frame";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { publishedStatements } from "../../lib/statements";

export default async function StatementsPage() {
  const reports = await publishedStatements(await headers());
  if (!reports) redirect("/entrar");
  return (
    <MemberFrame title="Prestações publicadas">
      <section className="panel" aria-label="Prestações disponíveis">
        {reports.length === 0 ? <p>Nenhuma prestação disponível para sua conta.</p> : (
          <ul className="match-list club-report-list">
            {reports.map((report) => (
              <li key={report.id}>
                <Link href={`/prestacoes/${report.id}`}>
                  <strong>{report.start.split("-").reverse().join("/")} a {report.end.split("-").reverse().join("/")}</strong>
                  <span>Versão {report.version}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </MemberFrame>
  );
}
