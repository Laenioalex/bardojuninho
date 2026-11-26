import type { publicMatches } from "./matches";

type Match = Awaited<ReturnType<typeof publicMatches>>["agenda"][number];

function calendarText(value: string) {
  return value.replaceAll("\\", "\\\\").replace(/\r\n|\r|\n/g, "\\n").replaceAll(";", "\\;").replaceAll(",", "\\,");
}

function calendarDate(value: Date) {
  return value.toISOString().replace(/[-:]|\.\d{3}/g, "");
}

function foldLine(line: string) {
  const encoder = new TextEncoder();
  let folded = "";
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      folded += "\r\n ";
      bytes = 1;
    }
    folded += character;
    bytes += size;
  }
  return folded;
}

function calendarEvent(game: Match, stamp: Date) {
  const club = "Bar do Juninho FC";
  const title = game.club_is_home ? `${club} × ${game.opponent}` : `${game.opponent} × ${club}`;
  const location = [game.venue, game.venue_neighborhood, game.venue_city, game.venue_state].filter(Boolean).join(", ");
  return [
    "BEGIN:VEVENT",
    `UID:${game.id}@bar-do-juninho-fc`,
    `DTSTAMP:${calendarDate(stamp)}`,
    `DTSTART:${calendarDate(game.starts_at)}`,
    `SUMMARY:${calendarText(title)}`,
    `LOCATION:${calendarText(location)}`,
    "END:VEVENT",
  ];
}

export function matchCalendar(games: Match[], filename: string) {
  const stamp = new Date();
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bar do Juninho FC//Agenda de jogos//PT-BR",
    ...games.flatMap((game) => calendarEvent(game, stamp)),
    "END:VCALENDAR",
    "",
  ].map(foldLine).join("\r\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + filename + '"',
      "Cache-Control": "no-store",
    },
  });
}
