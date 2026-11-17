import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { attendanceAdmin, responseLabels } from "../../../lib/attendance";
import { matchDate, statusLabels } from "../../../lib/matches";
import { inviteAthleteForm } from "./actions";

export default async function AttendancePage({
  searchParams,
}: { searchParams: Promise<{ temporada?: string; salvo?: string; erro?: string }> }) {
  const { temporada, salvo, erro } = await searchParams;
  const season = typeof temporada === "string" ? temporada : "";
  const dashboard = await attendanceAdmin(await headers(), season);
  if (!dashboard) notFound();
  const { athletes, invitations, matches, ranking, seasons } = dashboard;

  return (
    <main className="container identity-page">
      <Link href="/conta">Minha conta</Link>
      <h1>Convocações e estatísticas</h1>
      {salvo === "1" && <p role="status">Atleta convocado.</p>}
      {erro === "1" && <p role="alert">Não foi possível convocar. Verifique o prazo e se o atleta já foi convidado.</p>}
      <h2>Convocações por partida</h2>
      {matches.length === 0 && <p>Nenhuma partida disponível para convocação.</p>}
      {matches.map((match) => {
        const invited = invitations.filter((item) => item.match_id === match.id);
        const current = new Set(invited.map((item) => item.athlete_id));
        const options = athletes.filter((athlete) => !current.has(athlete.id));
        return (
          <details key={match.id}>
            <summary>{matchDate.format(match.starts_at)} · {match.opponent} · {statusLabels[match.match_status]}</summary>
            {invited.length === 0 ? <p>Nenhum atleta convocado.</p> : (
              <ul className="match-list">{invited.map((item) => (
                <li key={item.id}>
                  <strong>{item.athlete} ({item.athlete_id.slice(0, 8)})</strong>
                  <span>{responseLabels[item.response]}{item.responded_at && ` · ${matchDate.format(item.responded_at)}`}</span>
                </li>
              ))}</ul>
            )}
            {match.open && options.length > 0 && (
              <form className="identity-form" action={inviteAthleteForm}>
                <input type="hidden" name="match" value={match.id} />
                <label>Atleta
                  <select name="athlete" defaultValue="" required>
                    <option value="">Selecione</option>
                    {options.map((item) => <option key={item.id} value={item.id}>{item.label} ({item.id.slice(0, 8)})</option>)}
                  </select>
                </label>
                <button className="action">Convocar atleta</button>
              </form>
            )}
          </details>
        );
      })}
      <h2>Ranking interno</h2>
      {seasons.length > 0 && (
        <form className="match-filters" action="/admin/convocacoes">
          <label>Temporada
            <select name="temporada" defaultValue={seasons.some((item) => item.id === season) ? season : ""}>
              <option value="">Todas</option>
              {seasons.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <button className="action">Filtrar</button>
        </form>
      )}
      {ranking.length === 0 ? <p>Nenhuma súmula finalizada com eventos de atletas nesta seleção.</p> : (
        <div className="ranking-table">
          <table>
            <thead><tr><th scope="col">Atleta</th><th scope="col">Gols</th><th scope="col">Assistências</th><th scope="col">Amarelos</th><th scope="col">Vermelhos</th></tr></thead>
            <tbody>{ranking.map((item) => (
              <tr key={item.id}>
                <th scope="row">{item.label} ({item.id.slice(0, 8)})</th>
                <td>{item.goals}</td><td>{item.assists}</td><td>{item.yellow}</td><td>{item.red}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </main>
  );
}
