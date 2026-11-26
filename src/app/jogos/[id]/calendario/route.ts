import { matchCalendar } from "../../../../lib/match-calendar";
import { publicMatches } from "../../../../lib/matches";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { agenda } = await publicMatches("");
  const game = agenda.find((match) => match.id === id && match.status === "confirmed");
  if (!game) return new Response("Jogo confirmado não encontrado.", { status: 404 });

  return matchCalendar([game], "jogo-" + game.id + ".ics");
}
