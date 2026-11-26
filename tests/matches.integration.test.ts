import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { POST } from "../src/app/api/auth/[...all]/route";
import { database } from "../src/lib/db";
import { issueInvitation, redeemInvitation } from "../src/lib/invitations";
import { adminMatches, publicMatches, saveMatch } from "../src/lib/matches";

const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
assert.ok(url?.pathname === "/bar_juninho_matches_test" &&
  ["127.0.0.1", "localhost"].includes(url.hostname), "Use o PostgreSQL isolado bar_juninho_matches_test em loopback.");
const origin = "http://127.0.0.1:3225";
process.env.BETTER_AUTH_URL = origin;
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
after(async () => database().end());

function form(fields: Record<string, string | number>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, String(value));
  return data;
}

test("publicação, retrospecto e súmula com autorização e versão", async () => {
  const db = database();
  for (const migration of ["0001-identidade.sql", "0002-cadastros.sql", "0003-partidas.sql", "0009-local-e-arbitragem.sql", "0010-uf-adversarios.sql", "0011-metricas-da-sumula.sql"]) {
    await db.query(await readFile(`db/migrations/${migration}`, "utf8"));
  }
  const visitor = new Headers();
  const email = "fake-matches-admin@example.test";
  const password = randomBytes(22).toString("hex");
  const invite = await issueInvitation(email, null);
  assert.ok(invite);
  assert.ok(await redeemInvitation(invite, "FAKE Admin Partidas", password));
  const signedIn = await POST(new Request(`${origin}/api/auth/sign-in/email`, {
    method: "POST", headers: { origin, "Content-Type": "application/json", "x-forwarded-for": "192.0.2.13" },
    body: JSON.stringify({ email, password }),
  }), { params: Promise.resolve({ all: ["sign-in", "email"] }) });
  assert.equal(signedIn.status, 200);
  const actor = new Headers({ cookie: signedIn.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ") });
  assert.equal(await adminMatches(visitor), null);
  assert.equal(await adminMatches(actor), null);
  assert.equal(await saveMatch(visitor, form({ operation: "create" })), "forbidden");
  assert.equal(await saveMatch(actor, form({ operation: "create" })), "forbidden");

  // Fixture de sessão verificada. O teste de identidade exercita o caminho real de MFA.
  await db.query('UPDATE "user" SET "twoFactorEnabled" = true WHERE email = $1', [email]);
  await db.query('UPDATE session SET "mfaVerified" = true WHERE "userId" = (SELECT id FROM "user" WHERE email = $1)', [email]);
  assert.ok(await adminMatches(actor));
  const save = (fields: Record<string, string | number>) => saveMatch(actor, form(fields));

  const { rows: [season] } = await db.query<{ id: string }>(
    "INSERT INTO club_season (label, starts_on, ends_on) VALUES ('FAKE Temporada', '2024-12-01', '2099-01-31') RETURNING id",
  );
  const { rows: [opponent] } = await db.query<{ id: string }>("INSERT INTO club_opponent (name) VALUES ('FAKE Adversário') RETURNING id");
  const { rows: athletes } = await db.query<{ person_id: string }>(`WITH p AS (
    INSERT INTO club_person (name) VALUES ('FAKE Atleta 1'), ('FAKE Atleta 2') RETURNING id
  ) INSERT INTO club_athlete (person_id) SELECT id FROM p RETURNING person_id`);
  const base = { operation: "create", season: season.id, opponent: opponent.id, venue: "FAKE Campo", side: "away" };
  const id = randomUUID();
  assert.equal(await save({ ...base, id, starts_at: "2025-01-02T20:00", venue_state: "XX" }), "invalid");
  assert.equal(await save({ ...base, id, starts_at: "2025-02-30T20:00" }), "invalid");
  assert.equal(await save({ ...base, id, starts_at: "2024-01-31T20:00" }), "invalid");
  assert.equal(await save({ ...base, id, starts_at: "2025-01-02T20:00",
    venue_state: "SP", venue_city: "FAKE Cidade", venue_neighborhood: "FAKE Bairro", referee: "FAKE Árbitro",
  }), "saved");
  assert.equal((await adminMatches(actor))?.matches.find((match) => match.id === id)?.referee, "FAKE Árbitro");
  assert.equal(await save({ ...base, id, starts_at: "2025-01-02T20:00" }), "invalid");
  assert.equal((await publicMatches("")).summary.rate, null);
  assert.equal(await save({ id, operation: "publish", version: 1 }), "invalid");
  assert.equal(await save({ id, operation: "status", version: 1, status: "confirmed" }), "saved");
  const goal = { id, version: 2, operation: "event_add", kind: "goal", athlete_id: athletes[0].person_id,
    assistant_id: athletes[1].person_id, minute: 25 };
  assert.deepEqual((await Promise.all([save(goal), save(goal)])).sort(), ["invalid", "saved"]);
  assert.equal(await save({ id, operation: "score", version: 3, home_score: 0, away_score: 0 }), "invalid");
  assert.equal(await save({ id, operation: "score", version: 3, home_score: 1, away_score: 2 }), "saved");
  assert.equal((await publicMatches("")).results.length, 0);
  assert.equal(await save({ id, operation: "publish", version: 4 }), "saved");
  const published = await publicMatches(season.id);
  assert.deepEqual(published.summary, { games: 1, wins: 1, draws: 0, losses: 0, gf: 2, ga: 1, points: 3, rate: 1 });
  assert.equal(published.results[0].starts_at.toISOString(), "2025-01-02T23:00:00.000Z");
  assert.equal(published.results[0].club_is_home, false);
  assert.equal(published.results[0].venue_state, "SP");
  assert.equal(published.results[0].venue_city, "FAKE Cidade");
  assert.equal(published.results[0].venue_neighborhood, "FAKE Bairro");
  assert.ok(!Object.hasOwn(published.results[0], "referee"));
  assert.ok(!JSON.stringify(published).includes("FAKE Atleta"));
  assert.equal((await publicMatches(randomUUID())).summary.games, 0);

  assert.equal(await save({ id, operation: "score", version: 5, home_score: 2, away_score: 2 }), "invalid");
  const reason = "FAKE Correção de súmula";
  assert.equal(await save({ id, operation: "score", version: 5, home_score: 2, away_score: 2, reason }), "saved");
  const { rows: [audit] } = await db.query(`SELECT reason, before_state #>> '{match,home_score}' AS previous,
    after_state #>> '{match,home_score}' AS corrected FROM club_match_audit WHERE match_id = $1 ORDER BY id DESC LIMIT 1`, [id]);
  assert.deepEqual(audit, { reason, previous: "1", corrected: "2" });
  const card = { id, version: 6, operation: "event_add", kind: "yellow", athlete_id: athletes[0].person_id, minute: 75, reason };
  assert.equal(await save(card), "saved");
  const events = (await adminMatches(actor))?.events ?? [];
  assert.equal(events.length, 2);
  const yellow = events.find((event) => event.kind === "yellow");
  assert.ok(yellow);
  assert.equal(await save({ id, version: 7, operation: "event_remove", event_id: yellow.id, reason }), "saved");
  const metrics = { id, version: 8, operation: "metrics", club_shots: 8, club_saves: 0, club_fouls: "" };
  assert.equal(await save(metrics), "invalid");
  assert.equal(await save({ ...metrics, reason, club_shots: -1 }), "invalid");
  assert.equal(await save({ ...metrics, reason }), "saved");
  assert.equal(await save({ ...metrics, reason }), "invalid");
  const matchWithMetrics = (await publicMatches(season.id)).results.find((match) => match.id === id);
  assert.deepEqual([matchWithMetrics?.club_shots, matchWithMetrics?.club_saves, matchWithMetrics?.club_fouls], [8, 0, null]);
  assert.equal((await adminMatches(actor))?.events.length, 1);
  assert.equal((await db.query("SELECT 1 FROM club_match_event WHERE id = $1 AND removed_at IS NOT NULL", [yellow.id])).rowCount, 1);

  const upcoming = randomUUID();
  assert.equal(await save({ ...base, id: upcoming, side: "home", starts_at: "2099-01-03T18:00" }), "saved");
  assert.equal(await save({ id: upcoming, version: 1, operation: "status", status: "confirmed" }), "saved");
  assert.equal(await save({ id: upcoming, version: 2, operation: "score", home_score: 0, away_score: 0 }), "invalid");
  assert.equal(await save({ id: upcoming, version: 2, operation: "metrics", club_shots: 8 }), "invalid");
  assert.equal(await save({ id: upcoming, version: 2, operation: "publish" }), "saved");
  assert.equal(await save({ id: upcoming, version: 3, operation: "status", status: "postponed" }), "saved");
  assert.equal((await publicMatches("")).agenda[0].status, "postponed");
  assert.equal(await save({ id: upcoming, version: 4, operation: "status", status: "cancelled" }), "saved");
  assert.equal((await publicMatches("")).agenda[0].status, "cancelled");
  const { summary } = await publicMatches("");
  assert.deepEqual(summary, { games: 1, wins: 0, draws: 1, losses: 0, gf: 2, ga: 2, points: 1, rate: 1 / 3 });
});
