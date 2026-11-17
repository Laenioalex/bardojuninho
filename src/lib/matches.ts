import "server-only";

import type { PoolClient } from "pg";
import { administrator } from "./access";
import { database, transaction } from "./db";

type Status = "scheduled" | "confirmed" | "postponed" | "cancelled" | "finalized";
type Choice = { id: string; label: string };
type PublicMatch = {
  id: string; starts_at: Date; venue: string; club_is_home: boolean; status: Status;
  home_score: number | null; away_score: number | null; season: string; opponent: string;
};
type Match = PublicMatch & {
  season_id: string; opponent_id: string; local_start: string; published_at: Date | null; version: number;
};
type Event = { id: string; match_id: string; kind: string; athlete: string; assistant: string | null; minute: number | null };
type Audit = {
  id: string; match_id: string; operation: string; actor_id: string; reason: string | null; occurred_at: Date;
  previous_score: string | null; current_score: string | null;
};

export const statusLabels: Record<Status, string> = {
  scheduled: "Agendado", confirmed: "Confirmado", postponed: "Adiado", cancelled: "Cancelado", finalized: "Finalizado",
};

export const eventLabels: Record<string, string> = { goal: "Gol", yellow: "Cartão amarelo", red: "Cartão vermelho" };

export const matchDate = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo",
});

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const publicFields = `m.id, m.starts_at, m.venue, m.club_is_home, m.status,
  m.home_score, m.away_score, s.label AS season, o.name AS opponent`;
const matchTables = `FROM club_match m JOIN club_season s ON s.id = m.season_id
  JOIN club_opponent o ON o.id = m.opponent_id`;

export async function publicMatches(seasonId: string) {
  const empty = { seasons: [] as Choice[], agenda: [] as PublicMatch[], results: [] as PublicMatch[],
    summary: { games: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0, rate: null as number | null } };
  if (!process.env.DATABASE_URL) return empty;
  const selected = uuid.test(seasonId) ? seasonId : "";
  const [seasons, matches] = await Promise.all([
    database().query<Choice>(`SELECT s.id, s.label FROM club_season s
      WHERE EXISTS (SELECT 1 FROM club_match m WHERE m.season_id = s.id AND m.published_at IS NOT NULL)
      ORDER BY s.starts_on DESC, s.label`),
    database().query<PublicMatch>(`SELECT ${publicFields} ${matchTables}
      WHERE m.published_at IS NOT NULL AND ($1::uuid IS NULL OR m.season_id = $1)
      ORDER BY m.starts_at, m.id`, [selected || null]),
  ]);
  const summary = empty.summary;
  const results: PublicMatch[] = [];
  const agenda: PublicMatch[] = [];
  for (const match of matches.rows) {
    if (match.status !== "finalized") {
      if (match.status === "postponed" || match.starts_at.valueOf() >= Date.now()) agenda.push(match);
      continue;
    }
    if (match.home_score === null || match.away_score === null) continue;
    results.push(match);
    const [gf, ga] = match.club_is_home ? [match.home_score, match.away_score] : [match.away_score, match.home_score];
    summary.games++;
    summary.gf += gf;
    summary.ga += ga;
    if (gf > ga) summary.wins++;
    else if (gf === ga) summary.draws++;
    else summary.losses++;
  }
  summary.points = summary.wins * 3 + summary.draws;
  if (summary.games) summary.rate = summary.points / (summary.games * 3);
  return { seasons: seasons.rows, agenda, results: results.reverse(), summary };
}

export async function adminMatches(requestHeaders: Headers) {
  if (!await administrator(requestHeaders)) return null;
  const db = database();
  const [matches, seasons, opponents, athletes, events, audit] = await Promise.all([
    db.query<Match>(`SELECT ${publicFields}, m.season_id, m.opponent_id, m.version, m.published_at,
      to_char(m.starts_at AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI') AS local_start
      ${matchTables} ORDER BY m.starts_at DESC, m.id`),
    db.query<Choice>("SELECT id, label FROM club_season WHERE NOT archived ORDER BY starts_on DESC, label"),
    db.query<Choice>("SELECT id, name AS label FROM club_opponent WHERE NOT archived ORDER BY name"),
    db.query<Choice>(`SELECT a.person_id AS id, coalesce(a.sporting_name, p.name) AS label
      FROM club_athlete a JOIN club_person p ON p.id = a.person_id ORDER BY 2, 1`),
    db.query<Event>(`SELECT e.id, e.match_id, e.kind, e.minute,
      coalesce(a.sporting_name, p.name) AS athlete, coalesce(aa.sporting_name, ap.name) AS assistant
      FROM club_match_event e JOIN club_athlete a ON a.person_id = e.athlete_id JOIN club_person p ON p.id = a.person_id
      LEFT JOIN club_athlete aa ON aa.person_id = e.assistant_id LEFT JOIN club_person ap ON ap.id = aa.person_id
      WHERE e.removed_at IS NULL
      ORDER BY e.minute NULLS LAST, e.id`),
    db.query<Audit>(`SELECT id, match_id, operation, actor_id, reason, occurred_at,
      (before_state #>> '{match,home_score}') || ' × ' || (before_state #>> '{match,away_score}') AS previous_score,
      (after_state #>> '{match,home_score}') || ' × ' || (after_state #>> '{match,away_score}') AS current_score
      FROM (
      SELECT *, row_number() OVER (PARTITION BY match_id ORDER BY id DESC) AS recent
      FROM club_match_audit
    ) a WHERE recent <= 10 ORDER BY id DESC`),
  ]);
  return { matches: matches.rows, seasons: seasons.rows, opponents: opponents.rows,
    athletes: athletes.rows, events: events.rows, audit: audit.rows };
}

function field(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function naturalNumber(raw: string) {
  return /^\d{1,10}$/.test(raw) && Number(raw) <= 2_147_483_647 ? Number(raw) : null;
}

async function schedule(client: PoolClient, id: string, current: Match | undefined, data: FormData) {
  const seasonId = field(data, "season");
  const opponentId = field(data, "opponent");
  const start = field(data, "starts_at");
  const venue = field(data, "venue");
  const side = field(data, "side");
  if (!uuid.test(seasonId) || !uuid.test(opponentId) || !venue || venue.length > 140 ||
      (side !== "home" && side !== "away") || !/^(?!0000)\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(start)) return false;
  const parsed = new Date(start + "Z");
  if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 16) !== start) return false;
  if (current && (current.status === "finalized" || current.status === "cancelled")) return false;
  const options = await client.query<{ starts_at: Date }>(`SELECT
      $1::timestamp AT TIME ZONE 'America/Sao_Paulo' AS starts_at
      FROM club_season s CROSS JOIN club_opponent o
      WHERE s.id = $2 AND o.id = $3
      AND (NOT s.archived OR s.id = $4) AND (NOT o.archived OR o.id = $5)
      AND $1::timestamp::date BETWEEN s.starts_on AND s.ends_on
      AND (($1::timestamp AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo') = $1::timestamp
      FOR SHARE OF s, o`,
    [start, seasonId, opponentId, current?.season_id ?? null, current?.opponent_id ?? null],
  );
  if (!options.rows[0]) return false;
  const params = [id, seasonId, opponentId, options.rows[0].starts_at, venue, side === "home"];
  const updated = current
    ? await client.query(`UPDATE club_match SET season_id = $2, opponent_id = $3, starts_at = $4,
        venue = $5, club_is_home = $6 WHERE id = $1`, params)
    : await client.query(`INSERT INTO club_match (id, season_id, opponent_id, starts_at, venue, club_is_home)
        VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`, params);
  return Boolean(updated.rowCount);
}

const transitions: Record<Status, readonly Status[]> = {
  scheduled: ["confirmed", "postponed", "cancelled"],
  confirmed: ["postponed", "cancelled"],
  postponed: ["confirmed", "cancelled"],
  cancelled: [], finalized: [],
};

async function changeMatch(client: PoolClient, current: Match, operation: string, data: FormData) {
  const { id, status, club_is_home } = current;
  if (operation === "details") return schedule(client, id, current, data);
  if (operation === "status") {
    const next = field(data, "status") as Status;
    if (!transitions[status].includes(next)) return false;
    await client.query("UPDATE club_match SET status = $2 WHERE id = $1", [id, next]);
    return true;
  }
  if (operation === "publish") {
    if (current.published_at || (status !== "confirmed" && status !== "finalized")) return false;
    await client.query("UPDATE club_match SET published_at = now() WHERE id = $1", [id]);
    return true;
  }
  if (status !== "confirmed" && status !== "finalized") return false;
  if (operation === "score") {
    if (current.starts_at.valueOf() > Date.now()) return false;
    const home = naturalNumber(field(data, "home_score"));
    const away = naturalNumber(field(data, "away_score"));
    if (home === null || away === null) return false;
    const { rows: [summary] } = await client.query<{ goals: number }>(
      "SELECT count(*)::int AS goals FROM club_match_event WHERE match_id = $1 AND kind = 'goal' AND removed_at IS NULL", [id],
    );
    if (summary.goals > (club_is_home ? home : away)) return false;
    await client.query("UPDATE club_match SET status = 'finalized', home_score = $2, away_score = $3 WHERE id = $1", [id, home, away]);
    return true;
  }
  if (operation === "event_remove") {
    const eventId = field(data, "event_id");
    if (!uuid.test(eventId)) return false;
    return Boolean((await client.query(
      "UPDATE club_match_event SET removed_at = now() WHERE id = $1 AND match_id = $2 AND removed_at IS NULL",
      [eventId, id],
    )).rowCount);
  }
  if (operation !== "event_add") return false;
  const kind = field(data, "kind");
  const athlete = field(data, "athlete_id");
  const assistant = field(data, "assistant_id");
  const rawMinute = field(data, "minute");
  const minute = naturalNumber(rawMinute);
  if (!Object.hasOwn(eventLabels, kind) || !uuid.test(athlete) || (rawMinute && minute === null) ||
      (assistant && (kind !== "goal" || !uuid.test(assistant) || athlete === assistant))) return false;
  if (kind === "goal" && status === "finalized") {
    const { rows: [summary] } = await client.query<{ goals: number }>(
      "SELECT count(*)::int AS goals FROM club_match_event WHERE match_id = $1 AND kind = 'goal' AND removed_at IS NULL", [id],
    );
    if (summary.goals >= (club_is_home ? current.home_score! : current.away_score!)) return false;
  }
  const inserted = await client.query(`INSERT INTO club_match_event (match_id, kind, athlete_id, assistant_id, minute)
    SELECT $1, $2, a.person_id, $4, $5 FROM club_athlete a WHERE a.person_id = $3
    AND ($4::uuid IS NULL OR EXISTS (SELECT 1 FROM club_athlete WHERE person_id = $4))`,
    [id, kind, athlete, assistant || null, minute]);
  return Boolean(inserted.rowCount);
}

async function snapshot(client: PoolClient, id: string) {
  const { rows: [row] } = await client.query<{ state: object }>(`SELECT jsonb_build_object(
    'match', to_jsonb(m), 'events', (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.id), '[]'::jsonb)
      FROM club_match_event e WHERE e.match_id = m.id)
  ) AS state FROM club_match m WHERE m.id = $1`, [id]);
  return row.state;
}

export async function saveMatch(requestHeaders: Headers, data: FormData) {
  const actor = await administrator(requestHeaders);
  if (!actor) return "forbidden";
  if (!(data instanceof FormData)) return "invalid";
  const id = field(data, "id");
  const operation = field(data, "operation");
  const version = naturalNumber(field(data, "version"));
  const reason = field(data, "reason");
  if (!uuid.test(id) || reason.length > 500) return "invalid";
  return transaction(async (client) => {
    const { rows: [current] } = await client.query<Match>("SELECT * FROM club_match WHERE id = $1 FOR UPDATE", [id]);
    let before: object | null = null;
    if (operation === "create") {
      if (current || !await schedule(client, id, undefined, data)) return "invalid";
    } else {
      if (!current || current.version !== version || (current.status === "finalized" && operation !== "publish" && !reason)) return "invalid";
      before = await snapshot(client, id);
      if (!await changeMatch(client, current, operation, data)) return "invalid";
      await client.query("UPDATE club_match SET version = version + 1 WHERE id = $1", [id]);
    }
    await client.query(`INSERT INTO club_match_audit (match_id, actor_id, operation, reason, before_state, after_state)
      VALUES ($1, $2, $3, $4, $5, $6)`, [id, actor.id, operation, reason || null, before, await snapshot(client, id)]);
    return "saved";
  });
}
