import Image from "next/image";
import { neutralMetrics } from "../lib/neutral-matches";

export function TeamMark({ name, id, crest }: { name: string; id: string; crest: boolean }) {
  return (
    <span className="club-team-mark">
      {crest
        ? <Image src={`/admin/escudos/${id}`} alt="" width={52} height={52} unoptimized />
        : <span className="club-team-initial" aria-hidden="true">{name.slice(0, 2).toLocaleUpperCase("pt-BR")}</span>}
      <strong>{name}</strong>
    </span>
  );
}

type Comparison = { home: string; away: string } & Record<`${"home" | "away"}_${typeof neutralMetrics[number][0]}`, number | null>;

export function MatchComparison({ match }: { match: Comparison }) {
  const metrics = neutralMetrics.filter(([key]) => match[`home_${key}`] !== null || match[`away_${key}`] !== null);
  if (!metrics.length) return <p>Nenhuma estatística adicional registrada.</p>;
  return (
    <ul className="club-neutral-comparison">
      {metrics.map(([key, label]) => {
        const home = match[`home_${key}`];
        const away = match[`away_${key}`];
        const scale = Math.max(1, home ?? 0, away ?? 0);
        return (
          <li key={key}>
            <strong>{label}</strong>
            <div className="club-neutral-compare-bars">
              <span aria-label={match.home + ": " + (home ?? "sem registro")}>{home ?? "—"}</span>
              <span aria-hidden="true" className="club-neutral-track"><i style={{ width: `${100 * (home ?? 0) / scale}%` }} /></span>
              <span aria-hidden="true" className="club-neutral-track"><i style={{ width: `${100 * (away ?? 0) / scale}%` }} /></span>
              <span aria-label={match.away + ": " + (away ?? "sem registro")}>{away ?? "—"}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
