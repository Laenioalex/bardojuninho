import { adminNavigationDenied, adminPageHeaders } from "../admin-navigation";
import { AdminFrame } from "../admin-frame";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { adminMatches, eventLabels, matchDate, statusLabels } from "../../../lib/matches";
import { brazilianStates } from "../../../lib/locations";
import { saveMatchForm } from "./actions";

type Registry = NonNullable<Awaited<ReturnType<typeof adminMatches>>>;
type Match = Registry["matches"][number];

function MatchActionFields({ match, operation }: { match: Match; operation: string }) {
  return (
    <>
      <input type="hidden" name="id" value={match.id} />
      <input type="hidden" name="version" value={match.version} />
      <input type="hidden" name="operation" value={operation} />
    </>
  );
}

function ScheduleForm({ registry, match }: { registry: Registry; match?: Match }) {
  return (
    <form className="identity-form" action={saveMatchForm}>
      {match ? <MatchActionFields match={match} operation="details" /> : (
        <><input type="hidden" name="id" value={randomUUID()} /><input type="hidden" name="operation" value="create" /></>
      )}
      <label>Temporada
        <select name="season" defaultValue={match?.season_id ?? ""} required>
          <option value="">Selecione</option>
          {match && !registry.seasons.some((season) => season.id === match.season_id) && <option value={match.season_id}>{match.season} (arquivada)</option>}
          {registry.seasons.map((season) => <option key={season.id} value={season.id}>{season.label}</option>)}
        </select>
      </label>
      <label>Adversário
        <select name="opponent" defaultValue={match?.opponent_id ?? ""} required>
          <option value="">Selecione</option>
          {match && !registry.opponents.some((opponent) => opponent.id === match.opponent_id) && <option value={match.opponent_id}>{match.opponent} (arquivado)</option>}
          {registry.opponents.map((opponent) => <option key={opponent.id} value={opponent.id}>{opponent.label}</option>)}
        </select>
      </label>
      <label>Data e hora de São Paulo<input name="starts_at" type="datetime-local" defaultValue={match?.local_start} required /></label>
      <label>Local<input name="venue" maxLength={140} defaultValue={match?.venue} required /></label>
      <label>UF
        <select name="venue_state" defaultValue={match?.venue_state ?? ""}>
          <option value="">Não informada</option>
          {brazilianStates.map((state) => <option key={state}>{state}</option>)}
        </select>
      </label>
      <label>Cidade do jogo<input name="venue_city" maxLength={100} defaultValue={match?.venue_city ?? ""} /></label>
      <label>Bairro do jogo<input name="venue_neighborhood" maxLength={100} defaultValue={match?.venue_neighborhood ?? ""} /></label>
      <label>Árbitro (interno)<input name="referee" maxLength={120} defaultValue={match?.referee ?? ""} /></label>
      <label>Mando do Bar do Juninho FC
        <select name="side" defaultValue={match ? match.club_is_home ? "home" : "away" : ""} required>
          <option value="">Selecione</option><option value="home">Mandante</option><option value="away">Visitante</option>
        </select>
      </label>
      <button className="action">{match ? "Salvar agendamento" : "Agendar partida"}</button>
    </form>
  );
}

function Reason() {
  return <label>Justificativa da correção<input name="reason" maxLength={500} required /></label>;
}

function Scorecard({ match, registry }: { match: Match; registry: Registry }) {
  const finalized = match.status === "finalized";
  const events = registry.events.filter((event) => event.match_id === match.id);
  return (
    <>
      <h3>Súmula interna</h3>
      {match.started && (
        <form className="identity-form" action={saveMatchForm}>
          <MatchActionFields match={match} operation="metrics" />
          <p>Totais do Bar do Juninho FC. Deixe em branco quando não houver registro.</p>
          {([
            ["club_shots", "Finalizações"],
            ["club_saves", "Defesas do goleiro"],
            ["club_fouls", "Faltas cometidas"],
          ] as const).map(([key, label]) => (
            <label key={key}>{label}<input type="number" name={key} min={0} max={2147483647} defaultValue={match[key] ?? ""} /></label>
          ))}
          {finalized && <Reason />}
          <button className="action">Salvar estatísticas da súmula</button>
        </form>
      )}
      {events.length === 0 && <p>Nenhum evento registrado.</p>}
      <ul>
        {events.map((event) => (
          <li key={event.id}>
            {eventLabels[event.kind]} · {event.athlete}
            {event.minute !== null && ` · ${event.minute} min`}{event.assistant && ` · assistência de ${event.assistant}`}
            <form className="identity-form" action={saveMatchForm}>
              <MatchActionFields match={match} operation="event_remove" />
              <input type="hidden" name="event_id" value={event.id} />
              {finalized && <Reason />}
              <button className="text-button">Remover evento</button>
            </form>
          </li>
        ))}
      </ul>
      {registry.athletes.length > 0 && (
        <form className="identity-form" action={saveMatchForm}>
          <MatchActionFields match={match} operation="event_add" />
          <label>Evento
            <select name="kind" required>
              {Object.entries(eventLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>Atleta
            <select name="athlete_id" defaultValue="" required>
              <option value="">Selecione</option>
              {registry.athletes.map((athlete) => <option key={athlete.id} value={athlete.id}>{athlete.label} ({athlete.id.slice(0, 8)})</option>)}
            </select>
          </label>
          <label>Assistência (somente em gol)
            <select name="assistant_id" defaultValue="">
              <option value="">Sem assistência registrada</option>
              {registry.athletes.map((athlete) => <option key={athlete.id} value={athlete.id}>{athlete.label} ({athlete.id.slice(0, 8)})</option>)}
            </select>
          </label>
          <label>Minuto<input name="minute" type="number" min={0} max={2147483647} /></label>
          {finalized && <Reason />}
          <button className="action">Registrar evento</button>
        </form>
      )}
      <h3>{finalized ? "Corrigir placar" : "Finalizar partida"}</h3>
      <form className="identity-form" action={saveMatchForm}>
        <MatchActionFields match={match} operation="score" />
        <label>Gols do mandante ({match.club_is_home ? "Bar do Juninho FC" : match.opponent})
          <input type="number" min={0} max={2147483647} name="home_score" defaultValue={match.home_score ?? ""} required />
        </label>
        <label>Gols do visitante ({match.club_is_home ? match.opponent : "Bar do Juninho FC"})
          <input type="number" min={0} max={2147483647} name="away_score" defaultValue={match.away_score ?? ""} required />
        </label>
        {finalized && <Reason />}
        <button className="action">{finalized ? "Salvar correção" : "Finalizar com este placar"}</button>
      </form>
    </>
  );
}

const auditLabels: Record<string, string> = {
  create: "Agendamento", details: "Alteração do agendamento", status: "Mudança de estado",
  score: "Registro do placar", event_add: "Evento incluído", event_remove: "Evento removido", publish: "Publicação",
  metrics: "Estatísticas da súmula atualizadas",
};

export default async function AdminMatchesPage({ searchParams }: { searchParams: Promise<{ salvo?: string; erro?: string }> }) {
  const requestHeaders = await adminPageHeaders();
  const registry = await adminMatches(requestHeaders);
  if (!registry) return adminNavigationDenied(requestHeaders, "partidas");
  const { salvo, erro } = await searchParams;
  return (
    <AdminFrame section="partidas" title="Partidas do clube">
      {salvo === "1" && <p role="status">Partida atualizada.</p>}
      {erro === "1" && <p role="alert">Não foi possível salvar. Confira os campos, o estado e a versão da partida.</p>}
      <h2>Nova partida</h2>
      {registry.seasons.length > 0 && registry.opponents.length > 0 ? <ScheduleForm registry={registry} />
        : <p>Cadastre uma temporada e um adversário ativos em <Link href="/admin/cadastros">Cadastros do clube</Link>.</p>}
      <h2>Partidas cadastradas</h2>
      {registry.matches.length === 0 && <p>Nenhuma partida cadastrada.</p>}
      {registry.matches.map((match) => (
        <details id={`partida-${match.id}`} className="club-admin-match" key={match.id}>
          <summary>{matchDate.format(match.starts_at)} · {match.opponent} · {statusLabels[match.status]} · {match.published_at ? "Pública" : "Interna"}</summary>
          {match.status !== "cancelled" && match.status !== "finalized" && (
            <>
              <ScheduleForm registry={registry} match={match} />
              <form className="identity-form" action={saveMatchForm}>
                <MatchActionFields match={match} operation="status" />
                <label>Novo estado
                  <select name="status" defaultValue="" required>
                    <option value="">Selecione</option>
                    {match.status !== "confirmed" && <option value="confirmed">Confirmar</option>}
                    {match.status !== "postponed" && <option value="postponed">Adiar</option>}
                    <option value="cancelled">Cancelar</option>
                  </select>
                </label>
                <button className="action">Salvar estado</button>
              </form>
            </>
          )}
          {!match.published_at && (match.status === "confirmed" || match.status === "finalized") && (
            <form className="identity-form" action={saveMatchForm}>
              <MatchActionFields match={match} operation="publish" />
              <button className="action">Publicar no portal</button>
            </form>
          )}
          {(match.status === "confirmed" || match.status === "finalized") && <Scorecard match={match} registry={registry} />}
          <h3>Histórico recente</h3>
          <ul>{registry.audit.filter((event) => event.match_id === match.id).map((event) => (
            <li key={event.id}>{matchDate.format(event.occurred_at)} · {auditLabels[event.operation] ?? event.operation}
              {event.operation === "score" && event.current_score && ` · ${event.previous_score ? event.previous_score + " → " : ""}${event.current_score}`}
              {` · operador ${event.actor_id.slice(0, 8)}`}
              {event.reason && ` · ${event.reason}`}</li>
          ))}</ul>
        </details>
      ))}
    </AdminFrame>
  );
}
