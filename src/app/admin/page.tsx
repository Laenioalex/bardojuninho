import { adminNavigationDenied, adminPageHeaders } from "./admin-navigation";
import Link from "next/link";
import { adminOverview } from "../../lib/admin-overview";
import { matchDate, statusLabels } from "../../lib/matches";
import { PublicIcon } from "../public-icon";
import { AdminFrame } from "./admin-frame";

export default async function AdminPage() {
  const requestHeaders = await adminPageHeaders();
  const overview = await adminOverview(requestHeaders);
  if (!overview) return adminNavigationDenied(requestHeaders, "overview");

  const { totals, fixtures } = overview;
  const metrics = [
    { label: "Próximos jogos", value: totals.upcoming, href: "/admin/partidas", icon: "schedule" },
    { label: "Aguardando publicação", value: totals.unpublished, href: "/admin/partidas", icon: "results" },
    { label: "Respostas pendentes", value: totals.pending, href: "/admin/convocacoes", icon: "stats" },
    { label: "Atletas cadastrados", value: totals.athletes, href: "/admin/cadastros", icon: "overview" },
    { label: "Adversários ativos", value: totals.opponents, href: "/admin/cadastros", icon: "opponents" },
  ] as const;

  return (
    <AdminFrame section="overview" title="Painel administrativo">
      <ul className="club-admin-metrics">
        {metrics.map((metric) => (
          <li key={metric.label}>
            <Link className="panel" href={metric.href}>
              <PublicIcon name={metric.icon} />
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="panel club-admin-fixtures" aria-labelledby="admin-upcoming">
        <h2 id="admin-upcoming">Próximas partidas</h2>
        {fixtures.length === 0 ? <p>Nenhum próximo jogo agendado ou confirmado.</p> : (
          <ul className="match-list">
            {fixtures.map((match) => (
              <li key={match.id}>
                <Link href={`/admin/partidas#partida-${match.id}`}>Contra {match.opponent}</Link>
                <span><time dateTime={match.starts_at.toISOString()}>{matchDate.format(match.starts_at)}</time> · {match.venue}</span>
                <span>{statusLabels[match.status]} · {match.published ? "Publicado" : "Não publicado"}</span>
                <span>{match.confirmed} com presença confirmada · {match.pending} aguardando resposta</span>
              </li>
            ))}
          </ul>
        )}
        <Link className="action" href="/admin/partidas">Gerenciar partidas</Link>
      </section>
    </AdminFrame>
  );
}
