import { adminNavigationDenied, adminPageHeaders } from "../admin-navigation";
import { scoringAdmin } from "../../../lib/attendance";
import { AdminFrame } from "../admin-frame";

export default async function ScorersPage({ searchParams }: {
  searchParams: Promise<{ temporada?: string; posicao?: string }>;
}) {
  const { temporada, posicao } = await searchParams;
  const season = typeof temporada === "string" ? temporada : "";
  const requestHeaders = await adminPageHeaders();
  const view = await scoringAdmin(requestHeaders, season);
  if (!view) return adminNavigationDenied(requestHeaders, "artilharia");

  const positions = [...new Set(view.scorers.flatMap(({ position }) => position ? [position] : []))]
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
  const position = typeof posicao === "string" && positions.includes(posicao) ? posicao : "";
  const scorers = view.scorers.filter((athlete) => !position || athlete.position === position);
  const rows: (typeof scorers[number] & { rank: number })[] = [];
  for (const athlete of scorers) {
    const previous = rows.at(-1);
    const rank = previous?.goals === athlete.goals ? previous.rank : rows.length + 1;
    rows.push({ ...athlete, rank });
  }

  return (
    <AdminFrame section="artilharia" title="Artilharia">
      {view.seasons.length > 0 && (
        <form className="match-filters" action="/admin/artilharia">
          <label>Temporada
            <select name="temporada" defaultValue={view.seasons.some(({ id }) => id === season) ? season : ""}>
              <option value="">Todas</option>
              {view.seasons.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {positions.length > 0 && (
            <label>Posição
              <select name="posicao" defaultValue={position}>
                <option value="">Todas</option>
                {positions.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          )}
          <button className="action">Filtrar</button>
        </form>
      )}
      <section className="panel" aria-labelledby="artilharia-ranking">
        <h2 id="artilharia-ranking">Classificação por gols</h2>
        <p>Somente gols com autoria registrada em súmulas finalizadas.</p>
        {rows.length === 0 ? <p>Nenhum artilheiro nesta seleção.</p> : (
          <div className="ranking-table" tabIndex={0} role="region" aria-label="Tabela da artilharia">
            <table>
              <thead>
                <tr><th scope="col">Lugar</th><th scope="col">Atleta</th><th scope="col">Posição</th><th scope="col">Gols</th><th scope="col">Assistências</th></tr>
              </thead>
              <tbody>
                {rows.map((athlete) => (
                  <tr key={athlete.id}>
                    <td>{athlete.rank}º</td>
                    <th scope="row">{athlete.label} ({athlete.id.slice(0, 8)})</th>
                    <td>{athlete.position ?? "—"}</td>
                    <td><strong>{athlete.goals}</strong></td>
                    <td>{athlete.assists}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminFrame>
  );
}
