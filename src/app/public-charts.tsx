"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PublicIcon } from "./public-icon";

type Result = {
  id: string;
  opponent: string;
  starts_at: Date;
  club_is_home: boolean;
  home_score: number | null;
  away_score: number | null;
};

const chartDate = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit", month: "short", timeZone: "America/Sao_Paulo",
});
const averageFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const chartRanges = [4, 8] as const;

function ChartBar({ value, scale, kind }: { value: number; scale: number; kind: string }) {
  return (
    <div className="club-chart-series">
      <div className="club-chart-track" aria-hidden="true">
        <div className={`club-chart-bar ${kind}`} style={{ "--bar-width": `${100 * value / scale}%` } as CSSProperties} />
      </div>
      <strong>{value}</strong>
    </div>
  );
}

export function PublicCharts({ results }: { results: Result[] }) {
  const chartRef = useRef<HTMLElement>(null);
  const [range, setRange] = useState<(typeof chartRanges)[number]>(8);
  const hasResults = results.length > 0;
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      chart.dataset.inView = "true";
      observer.disconnect();
    }, { threshold: 0.08 });
    observer.observe(chart);
    return () => observer.disconnect();
  }, [hasResults]);
  const games = results.slice(0, range).reverse().flatMap((game) => {
    const { home_score, away_score } = game;
    if (home_score === null || away_score === null) return [];
    const [scored, conceded] = game.club_is_home ? [home_score, away_score] : [away_score, home_score];
    return [{ id: game.id, opponent: game.opponent, date: game.starts_at, scored, conceded }];
  });

  if (!games.length) return null;
  const goalScale = Math.max(1, ...games.flatMap(({ scored, conceded }) => [scored, conceded]));
  const points: number[] = [];
  for (const game of games) {
    const earned = game.scored > game.conceded ? 3 : game.scored === game.conceded ? 1 : 0;
    points.push((points.at(-1) ?? 0) + earned);
  }
  const meanGoals = games.reduce((total, game) => total + game.scored, 0) / games.length;

  return (
    <section ref={chartRef} className="club-public-list club-charts" aria-labelledby="forma-titulo">
      <div className="club-chart-heading">
        <h2 id="forma-titulo">Forma recente</h2>
        {results.length > 4 && (
          <div className="club-chart-range" role="group" aria-label="Recorte dos gráficos">
            {chartRanges.map((option) => (
              <button key={option} type="button" aria-pressed={range === option} onClick={() => setRange(option)}>
                Últimos {option} jogos
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="club-chart-summary panel">
        <p role="status">
          <strong>{points.at(-1)} de {games.length * 3} pontos</strong> em {games.length} {games.length === 1 ? "jogo" : "jogos"} · {averageFormat.format(meanGoals)} gol(s) marcado(s) por jogo
        </p>
        <ol className="club-form-results" aria-label="Sequência de resultados, do mais antigo ao mais recente">
          {games.map((game) => {
            const outcome = game.scored > game.conceded ? "Vitória" : game.scored === game.conceded ? "Empate" : "Derrota";
            const tone = game.scored > game.conceded ? "wins" : game.scored === game.conceded ? "draws" : "losses";
            return (
              <li key={game.id} className={tone}>
                <span aria-hidden="true">{outcome[0]}</span>
                <span className="club-chart-sr-only">{outcome} contra {game.opponent}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="club-chart-grid" key={range}>
        <article className="panel">
          <h3><PublicIcon name="stats" /> Gols por partida</h3>
          <p>Marcados em verde e sofridos em vermelho, do jogo mais antigo ao mais recente.</p>
          <ol className="club-chart-list">
            {games.map((game) => (
              <li key={game.id}>
                <strong>{game.opponent} · {chartDate.format(game.date)}</strong>
                <div role="group" aria-label="Gols marcados"><ChartBar value={game.scored} scale={goalScale} kind="scored" /></div>
                <div role="group" aria-label="Gols sofridos"><ChartBar value={game.conceded} scale={goalScale} kind="conceded" /></div>
              </li>
            ))}
          </ol>
        </article>
        <article className="panel">
          <h3><PublicIcon name="results" /> Pontos acumulados</h3>
          <p>Acúmulo nos {games.length} jogos exibidos. O máximo possível é {games.length * 3} pontos.</p>
          <ol className="club-chart-list">
            {games.map((game, index) => (
              <li key={game.id}>
                <strong>{game.opponent} · {chartDate.format(game.date)}</strong>
                <ChartBar value={points[index]} scale={games.length * 3} kind="points" />
              </li>
            ))}
          </ol>
        </article>
      </div>
    </section>
  );
}
