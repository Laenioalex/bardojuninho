import "server-only";

import { administrator } from "./access";
import { database } from "./db";

export async function adminOverview(headers: Headers) {
  if (!await administrator(headers)) return null;

  const db = database();
  const [totals, fixtures] = await Promise.all([
    db.query<{
      athletes: number; opponents: number; upcoming: number; unpublished: number; pending: number;
    }>(`SELECT
      (SELECT count(*)::int FROM club_athlete) AS athletes,
      (SELECT count(*)::int FROM club_opponent WHERE NOT archived) AS opponents,
      (SELECT count(*)::int FROM club_match WHERE starts_at > now() AND status IN ('scheduled', 'confirmed')) AS upcoming,
      (SELECT count(*)::int FROM club_match WHERE published_at IS NULL AND
        (status = 'finalized' OR (status = 'confirmed' AND starts_at > now()))) AS unpublished,
      (SELECT count(*)::int FROM club_invitation i JOIN club_match m ON m.id = i.match_id
        WHERE i.response = 'pending' AND m.status = 'confirmed' AND m.starts_at > now()) AS pending`),
    db.query<{
      id: string; opponent: string; starts_at: Date; venue: string;
      status: "scheduled" | "confirmed"; published: boolean; confirmed: number; pending: number;
    }>(`SELECT m.id, o.name AS opponent, m.starts_at, m.venue, m.status,
        m.published_at IS NOT NULL AS published,
        count(i.id) FILTER (WHERE i.response = 'confirmed')::int AS confirmed,
        count(i.id) FILTER (WHERE i.response = 'pending')::int AS pending
      FROM club_match m JOIN club_opponent o ON o.id = m.opponent_id
      LEFT JOIN club_invitation i ON i.match_id = m.id
      WHERE m.starts_at > now() AND m.status IN ('scheduled', 'confirmed')
      GROUP BY m.id, o.name
      ORDER BY m.starts_at, m.id LIMIT 5`),
  ]);

  return { totals: totals.rows[0], fixtures: fixtures.rows };
}
