import { adminNavigationDenied, adminPageHeaders } from "../admin-navigation";
import { AdminFrame } from "../admin-frame";
import { attendanceAdmin, responseLabels } from "../../../lib/attendance";
import { matchDate, statusLabels } from "../../../lib/matches";
import { inviteAthleteForm } from "./actions";

export default async function AttendancePage({
  searchParams,
}: { searchParams: Promise<{ temporada?: string; salvo?: string; erro?: string; ordenar?: string; posicao?: string }> }) {
  const { temporada, salvo, erro, ordenar, posicao } = await searchParams;
  const season = typeof temporada === "string" ? temporada : "";
  const requestHeaders = await adminPageHeaders();
  const dashboard = await attendanceAdmin(requestHeaders, season);
  if (!dashboard) return adminNavigationDenied(requestHeaders, "convocacoes");
  const { athletes, invitations, matches, ranking, seasons } = dashboard;
  const orders = {
    gols: "Gols",
    assistencias: "Assistências",
    participacoes: "Participações em gols",
    amarelos: "Cartões amarelos",
    vermelhos: "Cartões vermelhos",
  };
  const order = typeof ordenar === "string" && Object.hasOwn(orders, ordenar) ? ordenar : "gols";
  const positions = [...new Set(ranking.flatMap(({ position }) => position ? [position] : []))]
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
  const positionFilter = typeof posicao === "string" && positions.includes(posicao) ? posicao : "";
  const rows = ranking.filter((item) => !positionFilter || item.position === positionFilter).sort((a, b) => {
    if (order === "assistencias") return b.assists - a.assists;
    if (order === "participacoes") return (b.goals + b.assists) - (a.goals + a.assists);
    if (order === "amarelos") return b.yellow - a.yellow;
    if (order === "vermelhos") return b.red - a.red;
    return b.goals - a.goals;
  });
  const rankings = [
    { label: "Artilharia", field: "goals" },
    { label: "Assistências", field: "assists" },
    { label: "Cartões amarelos", field: "yellow" },
    { label: "Cartões vermelhos", field: "red" },
  ] as const;

  return (
    <AdminFrame section="convocacoes" title="Convocações e estatísticas">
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
          {positions.length > 0 && (
            <label>Posição
              <select name="posicao" defaultValue={positionFilter}>
                <option value="">Todas</option>
                {positions.map((position) => <option key={position}>{position}</option>)}
              </select>
            </label>
          )}
          <label>Ordenar ranking por
            <select name="ordenar" defaultValue={order}>
              {Object.entries(orders).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
            </select>
          </label>
          <button className="action">Filtrar</button>
        </form>
      )}
      {rows.length > 0 && (
        <div className="club-account-grid club-ranking-highlights">
          {rankings.map(({ label, field }) => {
            const highest = rows.reduce((largest, athlete) => Math.max(largest, athlete[field]), 0);
            const leaders = highest > 0 ? rows.filter((athlete) => athlete[field] === highest) : [];
            return (
              <section className="panel" key={field}>
                <h3>{label}</h3>
                {leaders.length ? (
                  <>
                    <strong className="club-ranking-count">{highest}</strong>
                    <ul>{leaders.map((athlete) => <li key={athlete.id}>{athlete.label} ({athlete.id.slice(0, 8)})</li>)}</ul>
                  </>
                ) : <p>Nenhum registro nesta seleção.</p>}
              </section>
            );
          })}
        </div>
      )}
      {rows.length === 0 ? <p>Nenhuma súmula finalizada com eventos de atletas nesta seleção.</p> : (
        <div className="ranking-table">
          <table>
            <thead><tr><th scope="col">Atleta</th><th scope="col">Posição</th><th scope="col">Gols</th><th scope="col">Assistências</th><th scope="col">Gols + assistências</th><th scope="col">Amarelos</th><th scope="col">Vermelhos</th></tr></thead>
            <tbody>{rows.map((item) => (
              <tr key={item.id}>
                <th scope="row">{item.label} ({item.id.slice(0, 8)})</th>
                <td>{item.position ?? "—"}</td>
                <td>{item.goals}</td><td>{item.assists}</td><td>{item.goals + item.assists}</td><td>{item.yellow}</td><td>{item.red}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </AdminFrame>
  );
}
