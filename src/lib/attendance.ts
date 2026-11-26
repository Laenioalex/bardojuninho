import "server-only";

import type { PoolClient } from "pg";
import { administrator, currentAccount } from "./access";
import { database, transaction } from "./db";
import type { statusLabels } from "./matches";

type ResponseStatus = "pending" | "confirmed" | "declined";
type Choice = { id: string; label: string };
type Match = { id: string; opponent: string; starts_at: Date; venue: string; open: boolean; match_status: keyof typeof statusLabels };
type Invitation = Match & { response: ResponseStatus; version: number; responded_at: Date | null };
type Totals = { goals: number; assists: number; yellow: number; red: number };
type Ranking = Choice & Totals & { position: string | null };

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const openMatch = "m.status = 'confirmed' AND m.starts_at > clock_timestamp()";
const countEvents = `count(*) FILTER (WHERE e.kind = 'goal' AND e.athlete_id = a.person_id)::int AS goals,
  count(*) FILTER (WHERE e.kind = 'goal' AND e.assistant_id = a.person_id)::int AS assists,
  count(*) FILTER (WHERE e.kind = 'yellow' AND e.athlete_id = a.person_id)::int AS yellow,
  count(*) FILTER (WHERE e.kind = 'red' AND e.athlete_id = a.person_id)::int AS red`;
const finalizedEvents = `JOIN club_match_event e ON (e.athlete_id = a.person_id OR e.assistant_id = a.person_id)
  AND e.removed_at IS NULL JOIN club_match m ON m.id = e.match_id AND m.status = 'finalized'`;

export const responseLabels: Record<ResponseStatus, string> = {
  pending: "Aguardando resposta", confirmed: "Confirmou", declined: "Recusou",
};

async function seasons() {
  const { rows } = await database().query<Choice>(
    `SELECT s.id, s.label FROM club_season s
       WHERE EXISTS (SELECT 1 FROM club_match m WHERE m.season_id = s.id AND m.status = 'finalized')
      ORDER BY s.starts_on DESC, s.label`,
  );
  return rows;
}

export async function athleteDashboard(requestHeaders: Headers, season: string) {
  const account = await currentAccount(requestHeaders);
  if (!account) return null;
  const db = database();
  const { rows: [athlete] } = await db.query<Choice>(`SELECT a.person_id AS id, coalesce(a.sporting_name, p.name) AS label
    FROM club_athlete a JOIN club_person p ON p.id = a.person_id WHERE p.account_id = $1`, [account.id]);
  if (!athlete) return null;

  const [invitations, totals, availableSeasons] = await Promise.all([
    db.query<Invitation>(`SELECT i.id, i.response, i.version, i.responded_at, m.starts_at, m.status AS match_status,
      m.venue, o.name AS opponent, (${openMatch}) AS open
      FROM club_invitation i JOIN club_match m ON m.id = i.match_id JOIN club_opponent o ON o.id = m.opponent_id
      JOIN club_person p ON p.id = i.athlete_id
      WHERE p.account_id = $1 AND p.id = $2 ORDER BY open DESC, m.starts_at DESC, i.id`, [account.id, athlete.id]),
    db.query<Totals>(`SELECT ${countEvents} FROM club_athlete a
      JOIN club_person p ON p.id = a.person_id ${finalizedEvents}
      WHERE p.account_id = $1 AND a.person_id = $2 AND ($3::uuid IS NULL OR m.season_id = $3)`,
      [account.id, athlete.id, uuid.test(season) ? season : null]),
    db.query<Choice>(`SELECT DISTINCT s.id, s.label, s.starts_on FROM club_season s
      JOIN club_match m ON m.season_id = s.id AND m.status = 'finalized'
      JOIN club_match_event e ON e.match_id = m.id AND e.removed_at IS NULL
      JOIN club_person p ON p.id = $2 AND p.account_id = $1
      WHERE e.athlete_id = p.id OR e.assistant_id = p.id ORDER BY s.starts_on DESC, s.label`, [account.id, athlete.id]),
  ]);
  return { athlete, invitations: invitations.rows, stats: totals.rows[0], seasons: availableSeasons.rows };
}

async function athleteRanking(season: string) {
  const { rows } = await database().query<Ranking>(`SELECT a.person_id AS id, coalesce(a.sporting_name, p.name) AS label, a.position, ${countEvents}
    FROM club_athlete a JOIN club_person p ON p.id = a.person_id ${finalizedEvents}
    WHERE ($1::uuid IS NULL OR m.season_id = $1)
    GROUP BY a.person_id, a.sporting_name, p.name ORDER BY goals DESC, assists DESC, label, id`,
    [uuid.test(season) ? season : null]);
  return rows;
}

export async function scoringAdmin(requestHeaders: Headers, season: string) {
  if (!await administrator(requestHeaders)) return null;
  const [ranking, availableSeasons] = await Promise.all([athleteRanking(season), seasons()]);
  return { scorers: ranking.filter(({ goals }) => goals > 0), seasons: availableSeasons };
}

export async function attendanceAdmin(requestHeaders: Headers, season: string) {
  if (!await administrator(requestHeaders)) return null;
  const db = database();
  const [matches, athletes, invitations, ranking, availableSeasons] = await Promise.all([
    db.query<Match>(`SELECT m.id, o.name AS opponent, m.starts_at, m.venue, m.status AS match_status,
      (${openMatch}) AS open FROM club_match m JOIN club_opponent o ON o.id = m.opponent_id
      WHERE (${openMatch}) OR EXISTS (SELECT 1 FROM club_invitation i WHERE i.match_id = m.id)
      ORDER BY open DESC, m.starts_at DESC, m.id`),
    db.query<Choice>(`SELECT a.person_id AS id, coalesce(a.sporting_name, p.name) AS label
      FROM club_athlete a JOIN club_person p ON p.id = a.person_id ORDER BY label, id`),
    db.query<{ id: string; match_id: string; athlete_id: string; athlete: string; response: ResponseStatus; responded_at: Date | null }>(
      `SELECT i.id, i.match_id, i.athlete_id, coalesce(a.sporting_name, p.name) AS athlete, i.response, i.responded_at
      FROM club_invitation i JOIN club_athlete a ON a.person_id = i.athlete_id
      JOIN club_person p ON p.id = a.person_id ORDER BY athlete, i.id`,
    ),
    athleteRanking(season),
    seasons(),
  ]);
  return { matches: matches.rows, athletes: athletes.rows, invitations: invitations.rows, ranking, seasons: availableSeasons };
}

async function lockOpenMatch(client: PoolClient, matchId: string) {
  const match = await client.query(`SELECT 1 FROM club_match WHERE id = $1 FOR UPDATE`, [matchId]);
  if (!match.rowCount) return false;
  const open = await client.query(`SELECT 1 FROM club_match m WHERE id = $1 AND (${openMatch})`, [matchId]);
  return Boolean(open.rowCount);
}

export async function inviteAthlete(requestHeaders: Headers, matchId: string, athleteId: string) {
  const actor = await administrator(requestHeaders);
  if (!actor) return "forbidden";
  if (!uuid.test(matchId) || !uuid.test(athleteId)) return "invalid";
  return transaction(async (client) => {
    if (!await lockOpenMatch(client, matchId)) return "invalid";
    const { rows: [invite] } = await client.query<{ id: string }>(`INSERT INTO club_invitation (match_id, athlete_id)
      SELECT m.id, a.person_id FROM club_match m CROSS JOIN club_athlete a
      WHERE m.id = $1 AND a.person_id = $2 AND (${openMatch})
      ON CONFLICT (match_id, athlete_id) DO NOTHING RETURNING id`, [matchId, athleteId]);
    if (!invite) return "invalid";
    await client.query(`INSERT INTO club_invitation_audit (invitation_id, actor_id, operation, new_response)
      VALUES ($1, $2, 'invite', 'pending')`, [invite.id, actor.id]);
    return "saved";
  });
}

export async function respondToInvitation(requestHeaders: Headers, invitationId: string, response: string, version: string) {
  const account = await currentAccount(requestHeaders);
  if (!account) return "forbidden";
  const expected = Number(version);
  if (!uuid.test(invitationId) || (response !== "confirmed" && response !== "declined") ||
      !/^\d{1,10}$/.test(version) || expected < 1 || expected > 2_147_483_647) return "invalid";
  return transaction(async (client) => {
    const { rows: [existing] } = await client.query<{ match_id: string }>(
      `SELECT i.match_id FROM club_invitation i JOIN club_person p ON p.id = i.athlete_id
        WHERE i.id = $1 AND p.account_id = $2 FOR SHARE OF p`, [invitationId, account.id],
    );
    if (!existing) return "forbidden";
    if (!await lockOpenMatch(client, existing.match_id)) return "invalid";
    const { rows: [previous] } = await client.query<{ response: ResponseStatus }>(
      "SELECT response FROM club_invitation WHERE id = $1 AND version = $2", [invitationId, expected],
    );
    if (!previous || previous.response === response) return "invalid";
    const changed = await client.query(`UPDATE club_invitation i SET response = $1,
      responded_at = clock_timestamp(), version = i.version + 1
      FROM club_match m WHERE i.id = $2 AND i.version = $3 AND i.match_id = m.id
      AND i.response <> $1 AND (${openMatch})`, [response, invitationId, expected]);
    if (!changed.rowCount) return "invalid";
    await client.query(`INSERT INTO club_invitation_audit (invitation_id, actor_id, operation, previous_response, new_response)
      VALUES ($1, $2, 'respond', $3, $4)`, [invitationId, account.id, previous.response, response]);
    return "saved";
  });
}
