import { PublicIcon } from "./public-icon";
import { PublicMetricRows } from "./public-metric-rows";

type Result = {
  id: string;
  opponent: string;
  club_is_home: boolean;
  home_score: number | null;
  away_score: number | null;
  club_shots: number | null;
  club_saves: number | null;
  club_fouls: number | null;
};

const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const buckets = ["0", "1", "2", "3+"];
const trackedMetrics = [
  { key: "club_shots", label: "Finalizações", icon: "goal" },
  { key: "club_saves", label: "Defesas do goleiro", icon: "opponents" },
  { key: "club_fouls", label: "Faltas cometidas", icon: "whistle" },
] as const;

function Frequency({ counts, total, label }: { counts: number[]; total: number; label: string }) {
  return (
    <ul className="club-frequency" aria-label={label}>
      {counts.map((count, index) => (
        <li key={buckets[index]}>
          <span>{buckets[index]} {index === 1 ? "gol" : "gols"}</span>
          <div className="club-frequency-track" aria-hidden="true">
            <span style={{ width: `${100 * count / total}%` }} />
          </div>
          <strong>{count} {count === 1 ? "jogo" : "jogos"}</strong>
        </li>
      ))}
    </ul>
  );
}

export function PublicPerformance({ results }: { results: Result[] }) {
  const scored = [0, 0, 0, 0];
  const conceded = [0, 0, 0, 0];
  let games = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;
  for (const game of results) {
    if (game.home_score === null || game.away_score === null) continue;
    const [ownGoals, otherGoals] = game.club_is_home
      ? [game.home_score, game.away_score] : [game.away_score, game.home_score];
    games++;
    goalsFor += ownGoals;
    goalsAgainst += otherGoals;
    scored[Math.min(ownGoals, 3)]++;
    conceded[Math.min(otherGoals, 3)]++;
  }

  return (
    <section className="club-public-list" aria-labelledby="analise-titulo">
      <h2 id="analise-titulo">Ataque e defesa</h2>
      {games === 0 ? <p className="panel">A análise aparece quando o clube publicar um resultado finalizado.</p> : (
        <div className="club-venue-grid club-analysis-grid">
          <article className="panel club-analysis-attack">
            <h3><PublicIcon name="goal" /> Produção ofensiva</h3>
            <PublicMetricRows metrics={[
              { label: "Gols marcados", icon: "goal", value: goalsFor },
              { label: "Gols por jogo", icon: "stats", value: decimal.format(goalsFor / games) },
              { label: "Jogos sem marcar", icon: "ball", value: scored[0] },
            ]} />
            <p>Marcou em {percent.format((games - scored[0]) / games)} dos jogos.</p>
            <Frequency counts={scored} total={games} label="Frequência de gols marcados por partida" />
          </article>
          <article className="panel club-analysis-defense">
            <h3><PublicIcon name="opponents" /> Solidez defensiva</h3>
            <PublicMetricRows metrics={[
              { label: "Gols sofridos", icon: "goal", value: goalsAgainst },
              { label: "Sofridos por jogo", icon: "stats", value: decimal.format(goalsAgainst / games) },
              { label: "Jogos sem sofrer", icon: "opponents", value: conceded[0] },
            ]} />
            <p>Ficou sem sofrer gols em {percent.format(conceded[0] / games)} dos jogos.</p>
            <Frequency counts={conceded} total={games} label="Frequência de gols sofridos por partida" />
          </article>
        </div>
      )}
      <section className="panel club-recorded-metrics">
        <h3>Estatísticas da súmula</h3>
        <p>As médias consideram somente partidas com registro em cada indicador.</p>
        <PublicMetricRows metrics={trackedMetrics.map(({ key, label, icon }) => {
            const values = results.flatMap((game) => game[key] === null ? [] : [game[key]]);
            const total = values.reduce((sum, value) => sum + value, 0);
            return {
              label, icon, value: values.length ? total : "Sem registro",
              description: values.length ? `${decimal.format(total / values.length)} por jogo · ${values.length} de ${games} partidas` : undefined,
            };
          })} />
      </section>
      {trackedMetrics.some(({ key }) => results.some((game) => game[key] !== null)) && (
        <section aria-labelledby="metricas-por-jogo">
          <h3 id="metricas-por-jogo">Indicadores por partida</h3>
          <div className="club-chart-grid club-telemetry-grid">
            {trackedMetrics.map(({ key, label, icon }) => {
              const recorded = results.filter((game) => game[key] !== null).slice(0, 6);
              if (!recorded.length) return null;
              const max = Math.max(1, ...recorded.map((game) => game[key] ?? 0));
              return (
                <article className="panel" key={key}>
                  <h4><PublicIcon name={icon} /> {label}</h4>
                  <ul className="club-chart-list">
                    {recorded.map((game) => (
                      <li key={game.id}>
                        <span>{game.opponent}</span>
                        <div className="club-chart-series">
                          <div className="club-frequency-track" aria-hidden="true"><span style={{ width: `${100 * (game[key] ?? 0) / max}%` }} /></div>
                          <strong>{game[key]}</strong>
                        </div>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </section>
  );
}
