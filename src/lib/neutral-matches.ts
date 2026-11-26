import "server-only";

import { administrator } from "./access";
import { database, transaction } from "./db";

export const neutralMetrics = [
  ["shots", "Finalizações"],
  ["saves", "Defesas"],
  ["fouls", "Faltas cometidas"],
] as const;

type Totals = Record<`${"home" | "away"}_${typeof neutralMetrics[number][0]}`, number | null>;
type Match = Totals & {
  id: string; home_id: string; away_id: string; starts_at: Date; venue: string | null;
  home_score: number | null; away_score: number | null; version: number;
};
type Goal = { id: string; match_id: string; side: "home" | "away"; scorer: string | null; minute: number | null };

export function hasNeutralDemo() {
  if (process.env.MATCHES_DEMO !== "1" || !process.env.DATABASE_URL) return false;
  const url = new URL(process.env.DATABASE_URL);
  return url.hostname === "127.0.0.1" && url.pathname === "/bar_juninho_visual_demo";
}

export async function neutralDemo() {
  if (!hasNeutralDemo()) return [];
  const db = database();
  const { rows } = await db.query<Totals & {
    id: string; home: string; away: string; home_score: number | null; away_score: number | null;
    starts_at: Date; venue: string | null; goals: Pick<Goal, "side" | "scorer" | "minute">[];
  }>(`SELECT m.id, h.name AS home, a.name AS away, m.home_score, m.away_score, m.starts_at, m.venue,
      m.home_shots, m.away_shots, m.home_saves, m.away_saves, m.home_fouls, m.away_fouls,
      (SELECT coalesce(jsonb_agg(jsonb_build_object('side', g.side, 'scorer', g.scorer, 'minute', g.minute)
        ORDER BY g.minute NULLS LAST, g.id), '[]'::jsonb) FROM club_neutral_goal g
        WHERE g.match_id = m.id AND g.removed_at IS NULL) AS goals
    FROM club_neutral_match m
    JOIN club_opponent h ON h.id = m.home_id JOIN club_opponent a ON a.id = m.away_id
    WHERE m.id = 'fb47ae50-6850-4525-8d74-17922abc0001'`);
  return rows;
}
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const keys = ["home_score", "away_score", ...neutralMetrics.flatMap(([key]) => [`home_${key}`, `away_${key}`])];

function text(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function wholeNumber(value: string) {
  return /^\d{1,10}$/.test(value) && Number(value) <= 2147483647 ? Number(value) : null;
}

export async function neutralMatchAdmin(headers: Headers) {
  if (!await administrator(headers)) return null;
  const db = database();
  const [teams, matches, goals] = await Promise.all([
    db.query<{ id: string; name: string; crest: boolean }>(`SELECT o.id, o.name,
      EXISTS(SELECT 1 FROM club_opponent_crest c WHERE c.opponent_id = o.id) AS crest
      FROM club_opponent o WHERE NOT o.archived ORDER BY o.name, o.id`),
    db.query<Match & { home: string; away: string; home_crest: boolean; away_crest: boolean; started: boolean }>(`SELECT m.*,
      m.starts_at <= now() AS started,
      h.name AS home, a.name AS away, hc.opponent_id IS NOT NULL AS home_crest, ac.opponent_id IS NOT NULL AS away_crest
      FROM club_neutral_match m JOIN club_opponent h ON h.id = m.home_id JOIN club_opponent a ON a.id = m.away_id
      LEFT JOIN club_opponent_crest hc ON hc.opponent_id = h.id LEFT JOIN club_opponent_crest ac ON ac.opponent_id = a.id
      ORDER BY m.starts_at DESC, m.id`),
    db.query<Goal>("SELECT id, match_id, side, scorer, minute FROM club_neutral_goal WHERE removed_at IS NULL ORDER BY minute NULLS LAST, id"),
  ]);
  return { teams: teams.rows, matches: matches.rows, goals: goals.rows };
}

export async function saveNeutralMatch(headers: Headers, form: FormData) {
  const actor = await administrator(headers);
  if (!actor) return "forbidden";
  const operation = text(form, "operation");
  const reason = text(form, "reason");
  if (reason.length > 500) return "invalid";

  return transaction(async (client) => {
    let id = text(form, "id");
    let current: Match | undefined;
    let change: unknown;
    if (operation === "create") {
      const home = text(form, "home");
      const away = text(form, "away");
      const venue = text(form, "venue");
      const date = text(form, "starts_at");
      if (!uuid.test(home) || !uuid.test(away) || home === away || venue.length > 140 ||
          !/^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(date)) return "invalid";
      const parsed = new Date(date + "Z");
      if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 16) !== date) return "invalid";
      const { rows: [created] } = await client.query<Match>(`INSERT INTO club_neutral_match (home_id, away_id, starts_at, venue)
        SELECT h.id, a.id, $3::timestamp AT TIME ZONE 'America/Sao_Paulo', $4
        FROM club_opponent h CROSS JOIN club_opponent a
        WHERE h.id = $1 AND a.id = $2 AND NOT h.archived AND NOT a.archived
        AND (($3::timestamp AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo') = $3::timestamp
        ON CONFLICT DO NOTHING RETURNING *`, [home, away, date, venue || null]);
      if (!created) return "invalid";
      id = created.id;
      change = created;
    } else {
      if (!uuid.test(id)) return "invalid";
      const { rows: [match] } = await client.query<Match>("SELECT * FROM club_neutral_match WHERE id = $1 FOR UPDATE", [id]);
      if (!match || match.version !== wholeNumber(text(form, "version")) ||
          match.starts_at.valueOf() > Date.now() || (match.home_score !== null && !reason)) return "invalid";
      current = match;

      if (operation === "stats") {
        const raw = keys.map((key) => text(form, key));
        const values = raw.map(wholeNumber);
        const [home, away] = values;
        if (values.some((value, index) => value === null && raw[index]) || (home === null) !== (away === null)) return "invalid";
        const { rows: [goals] } = await client.query<{ home: number; away: number }>(`SELECT
          count(*) FILTER (WHERE side = 'home')::int AS home, count(*) FILTER (WHERE side = 'away')::int AS away
          FROM club_neutral_goal WHERE match_id = $1 AND removed_at IS NULL`, [id]);
        if ((home !== null && goals.home > home) || (away !== null && goals.away > away)) return "invalid";
        const { rows: [updated] } = await client.query<Match>(`UPDATE club_neutral_match SET
          home_score=$2, away_score=$3, home_shots=$4, away_shots=$5, home_saves=$6, away_saves=$7,
          home_fouls=$8, away_fouls=$9 WHERE id=$1 RETURNING *`, [id, ...values]);
        change = updated;
      } else if (operation === "goal") {
        const side = text(form, "side");
        const scorer = text(form, "scorer");
        const rawMinute = text(form, "minute");
        const minute = wholeNumber(rawMinute);
        if ((side !== "home" && side !== "away") || scorer.length > 120 || (rawMinute && minute === null)) return "invalid";
        const score = side === "home" ? match.home_score : match.away_score;
        const { rows: [existing] } = await client.query<{ count: number }>(
          "SELECT count(*)::int AS count FROM club_neutral_goal WHERE match_id = $1 AND side = $2 AND removed_at IS NULL", [id, side],
        );
        if (score !== null && existing.count >= score) return "invalid";
        const { rows: [goal] } = await client.query<Goal>(`INSERT INTO club_neutral_goal (id, match_id, side, scorer, minute)
          VALUES (gen_random_uuid(), $1, $2, $3, $4) RETURNING *`, [id, side, scorer || null, minute]);
        change = goal;
      } else if (operation === "remove_goal") {
        const goalId = text(form, "goal_id");
        if (!uuid.test(goalId)) return "invalid";
        const { rows: [goal] } = await client.query<Goal>(
          "UPDATE club_neutral_goal SET removed_at = now() WHERE id = $1 AND match_id = $2 AND removed_at IS NULL RETURNING *", [goalId, id],
        );
        if (!goal) return "invalid";
        change = goal;
      } else return "invalid";
      await client.query("UPDATE club_neutral_match SET version = version + 1 WHERE id = $1", [id]);
    }

    await client.query(`INSERT INTO club_neutral_audit (match_id, actor_id, action, reason, before_state, after_state)
      VALUES ($1,$2,$3,$4,$5,$6)`, [id, actor.id, operation, reason || null, current ?? null, change]);
    return "saved";
  });
}
