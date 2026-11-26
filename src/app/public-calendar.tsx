import Link from "next/link";
import { matchMonthLabel } from "../lib/matches";

const dayOfMonth = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric", timeZone: "America/Sao_Paulo",
});
const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function monthLink(date: Date, filters: string) {
  if (date.getUTCFullYear() < 1000 || date.getUTCFullYear() > 9999) return null;
  const params = new URLSearchParams(filters);
  params.set("mes", date.toISOString().slice(0, 7));
  return "/jogos?" + params.toString() + "#agenda";
}

export function PublicCalendar({ month, matches, filters }: {
  month: string;
  matches: { id: string; starts_at: Date }[];
  filters: string;
}) {
  const firstDay = new Date(month + "-01T12:00:00Z");
  const lastDay = new Date(firstDay);
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
  const previous = new Date(firstDay);
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  const next = new Date(firstDay);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const previousHref = monthLink(previous, filters);
  const nextHref = monthLink(next, filters);
  const gamesByDay = new Map<number, string[]>();
  for (const match of matches) {
    const day = Number(dayOfMonth.format(match.starts_at));
    const ids = gamesByDay.get(day) ?? [];
    ids.push(match.id);
    gamesByDay.set(day, ids);
  }

  return (
    <div className="club-month-view">
      <nav className="club-month-controls" aria-label="Navegação do calendário">
        {previousHref && <Link href={previousHref}><span aria-hidden="true">←</span> Mês anterior</Link>}
        <Link href={`/jogos${filters ? "?" + filters : ""}#agenda`}>Ver todos os meses</Link>
        {nextHref && <Link href={nextHref}>Próximo mês <span aria-hidden="true">→</span></Link>}
      </nav>
      <table className="club-month-grid">
        <caption>Calendário de {matchMonthLabel.format(firstDay)}</caption>
        <thead><tr>{weekdays.map((day) => <th scope="col" key={day}>{day}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: Math.ceil((firstDay.getUTCDay() + lastDay.getUTCDate()) / 7) }, (_, week) => (
            <tr key={week}>
              {weekdays.map((weekday, index) => {
                const day = week * 7 + index + 1 - firstDay.getUTCDay();
                const ids = gamesByDay.get(day);
                if (day < 1 || day > lastDay.getUTCDate()) return <td key={weekday} />;
                return (
                  <td key={weekday}>
                    {ids ? (
                      <a href={`#agenda-${ids[0]}`} aria-label={`Dia ${day}, ${ids.length} ${ids.length === 1 ? "jogo" : "jogos"}`}>
                        {day}<span aria-hidden="true">{ids.length > 1 ? ids.length : "•"}</span>
                      </a>
                    ) : <span>{day}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
