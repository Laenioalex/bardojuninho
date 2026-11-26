import { matchCalendar } from "../../../lib/match-calendar";
import { matchMonth, publicMatches } from "../../../lib/matches";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const { agenda } = await publicMatches(params.get("temporada") ?? "");
  const opponent = params.get("adversario");
  const venue = params.get("mando");
  const status = params.get("situacao");
  const month = params.get("mes");
  const games = agenda.filter((game) => (
    game.status === "confirmed" &&
    (!status || status === game.status) &&
    (!opponent || game.opponent_id === opponent) &&
    (!month || matchMonth(game.starts_at) === month) &&
    (venue !== "casa" && venue !== "fora" || game.club_is_home === (venue === "casa"))
  ));
  if (!games.length) return new Response("Nenhum jogo confirmado nesta seleção.", { status: 404 });
  return matchCalendar(games, "agenda-bar-do-juninho-fc.ics");
}
