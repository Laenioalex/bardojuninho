import { PublicIcon } from "./public-icon";
import { PublicMetricRows, type PublicMetric } from "./public-metric-rows";

type Summary = { games: number; wins: number; draws: number; losses: number; gf: number; ga: number; points: number; rate: number | null };

const percentage = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export function PublicRetrospective({ summary }: { summary: Summary }) {
  const outcomes = [
    { label: "Vitórias", value: summary.wins, icon: "results", tone: "wins" },
    { label: "Empates", value: summary.draws, icon: "balance", tone: "draws" },
    { label: "Derrotas", value: summary.losses, icon: "downturn", tone: "losses" },
  ] as const;
  const groups: { label: string; metrics: readonly PublicMetric[] }[] = [
    { label: "Resultados", metrics: outcomes },
    { label: "Gols", metrics: [
      { label: "Gols pró", value: summary.gf, icon: "goal" },
      { label: "Gols contra", value: summary.ga, icon: "opponents" },
      { label: "Saldo", value: summary.gf - summary.ga, icon: "balance" },
    ] },
    { label: "Campanha", metrics: [
      { label: "Jogos", value: summary.games, icon: "ball" },
      { label: "Pontos", value: summary.points, icon: "results" },
      { label: "Aproveitamento", value: summary.rate === null ? "—" : percentage.format(summary.rate), icon: "stats" },
    ] },
  ];

  return (
    <section className="panel retrospective club-retrospective" id="retrospecto" aria-labelledby="retrospecto-titulo">
      <h2 id="retrospecto-titulo" className="club-section-title"><PublicIcon name="stats" /> Retrospecto</h2>
      {summary.games > 0 && (
        <div className="club-outcome-bar" aria-hidden="true">
          {outcomes.filter(({ value }) => value > 0).map(({ value, tone }) => (
            <div key={tone} className={tone} style={{ flexGrow: value }} />
          ))}
        </div>
      )}
      <div className="club-retrospective-grid">
        {groups.map(({ label, metrics }) => (
          <section className="club-retrospective-group" key={label}>
            <h3>{label}</h3>
            <PublicMetricRows metrics={metrics} />
          </section>
        ))}
      </div>
    </section>
  );
}
