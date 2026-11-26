import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { after, test } from "node:test";
import { POST } from "../src/app/api/auth/[...all]/route";
import { athleteDashboard, attendanceAdmin, inviteAthlete, respondToInvitation, scoringAdmin } from "../src/lib/attendance";
import { adminOverview } from "../src/lib/admin-overview";
import { database } from "../src/lib/db";
import { issueInvitation, redeemInvitation } from "../src/lib/invitations";

const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
assert.ok(url?.pathname === "/bar_juninho_attendance_test" &&
  ["127.0.0.1", "localhost"].includes(url.hostname), "Use o PostgreSQL isolado bar_juninho_attendance_test em loopback.");
const origin = "http://127.0.0.1:3226";
process.env.BETTER_AUTH_URL = origin;
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
after(async () => database().end());

async function account(email: string, actorId: string | null, address: string) {
  const password = randomBytes(20).toString("hex");
  const token = await issueInvitation(email, actorId);
  assert.ok(token);
  assert.ok(await redeemInvitation(token, "FAKE Conta Atleta", password));
  const { rows: [user] } = await database().query<{ id: string }>('SELECT id FROM "user" WHERE email = $1', [email]);
  const result = await POST(new Request(`${origin}/api/auth/sign-in/email`, {
    method: "POST", headers: { origin, "Content-Type": "application/json", "x-forwarded-for": address },
    body: JSON.stringify({ email, password }),
  }), { params: Promise.resolve({ all: ["sign-in", "email"] }) });
  assert.equal(result.status, 200);
  const headers = new Headers({ cookie: result.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ") });
  return { id: user.id, headers };
}

async function athlete(accountId: string, name: string) {
  const { rows: [row] } = await database().query<{ person_id: string }>(
    `WITH p AS (INSERT INTO club_person (account_id, name) VALUES ($1, $2) RETURNING id)
     INSERT INTO club_athlete (person_id) SELECT id FROM p RETURNING person_id`, [accountId, name],
  );
  return row.person_id;
}

test("convocações privadas, prazo, concorrência e estatísticas de súmulas finalizadas", async () => {
  const db = database();
  for (const migration of ["0001-identidade.sql", "0002-cadastros.sql", "0003-partidas.sql", "0004-convocacoes.sql"]) {
    await db.query(await readFile(`db/migrations/${migration}`, "utf8"));
  }
  const guest = new Headers();
  const admin = await account("fake-admin-attendance@example.test", null, "192.0.2.25");
  const playerA = await account("fake-attendance-a@example.test", admin.id, "192.0.2.26");
  const playerB = await account("fake-attendance-b@example.test", admin.id, "192.0.2.27");
  const member = await account("fake-attendance-unlinked@example.test", admin.id, "192.0.2.28");
  const individualA = await athlete(playerA.id, "FAKE Atleta A");
  const individualB = await athlete(playerB.id, "FAKE Atleta B");
  await db.query("UPDATE club_athlete SET position = 'Atacante' WHERE person_id = $1", [individualA]);
  const { rows: [season, another] } = await db.query<{ id: string }>(`INSERT INTO club_season (label, starts_on, ends_on)
    VALUES ('FAKE Temporada 1', current_date - 30, current_date + 30),
           ('FAKE Temporada 2', current_date - 60, current_date + 60) RETURNING id`);
  const { rows: [opponent] } = await db.query<{ id: string }>("INSERT INTO club_opponent (name) VALUES ('FAKE Adversário') RETURNING id");
  const { rows: [upcoming, finalized, closed] } = await db.query<{ id: string }>(`INSERT INTO club_match
    (id, season_id, opponent_id, starts_at, venue, club_is_home, status, home_score, away_score)
    VALUES (gen_random_uuid(), $1, $2, now() + interval '2 days', 'FAKE Campo', true, 'confirmed', null, null),
           (gen_random_uuid(), $1, $2, now() - interval '2 days', 'FAKE Campo', true, 'finalized', 2, 0),
           (gen_random_uuid(), $3, $2, clock_timestamp(), 'FAKE Campo', true, 'confirmed', null, null)
    RETURNING id`, [season.id, opponent.id, another.id]);

  for (const headers of [guest, playerA.headers, admin.headers]) {
    assert.equal(await attendanceAdmin(headers, ""), null);
    assert.equal(await adminOverview(headers), null);
    assert.equal(await scoringAdmin(headers, ""), null);
    assert.equal(await inviteAthlete(headers, upcoming.id, individualA), "forbidden");
  }
  assert.equal(await athleteDashboard(guest, ""), null);
  assert.equal(await athleteDashboard(member.headers, ""), null);

  // Sessão verificada como fixture. O teste de identidade exercita o MFA real.
  await db.query('UPDATE "user" SET "twoFactorEnabled" = true WHERE id = $1', [admin.id]);
  await db.query('UPDATE session SET "mfaVerified" = true WHERE "userId" = $1', [admin.id]);
  assert.deepEqual((await Promise.all([
    inviteAthlete(admin.headers, upcoming.id, individualA), inviteAthlete(admin.headers, upcoming.id, individualA),
  ])).sort(), ["invalid", "saved"]);
  assert.equal(await inviteAthlete(admin.headers, upcoming.id, individualB), "saved");
  const operations = await adminOverview(admin.headers);
  assert.deepEqual(operations?.totals, { athletes: 2, opponents: 1, upcoming: 1, unpublished: 2, pending: 2 });
  assert.equal(operations?.fixtures[0].id, upcoming.id);
  assert.equal(operations?.fixtures[0].pending, 2);
  await db.query(`INSERT INTO club_match_event (match_id, kind, athlete_id, assistant_id, removed_at) VALUES
    ($1, 'goal', $2, $3, null), ($1, 'yellow', $2, null, null),
    ($1, 'red', $2, null, now()), ($4, 'goal', $2, null, null)`, [finalized.id, individualA, individualB, upcoming.id]);
  if (process.env.ADMIN_OVERVIEW_HTTP_TEST === "1") {
    const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3226"], {
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, windowsHide: true, stdio: "ignore",
    });
    try {
      let ready = false;
      for (let attempt = 0; attempt < 40; attempt++) {
        try { ready = (await fetch(origin + "/entrar")).ok; if (ready) break; } catch {}
        await wait(200);
      }
      assert.ok(ready);
      for (const [headers, status] of [[guest, 307], [playerA.headers, 404]] as const) {
        assert.equal((await fetch(origin + "/admin", { headers, redirect: "manual" })).status, status);
        assert.equal((await fetch(origin + "/admin/artilharia", { headers, redirect: "manual" })).status, status);
      }
      const page = await fetch(origin + "/admin", { headers: admin.headers });
      assert.equal(page.status, 200);
      const html = await page.text();
      assert.ok(html.includes("Painel administrativo"));
      assert.ok(html.includes("/admin/partidas#partida-" + upcoming.id));
      assert.ok(!html.includes("fake-attendance-a@example.test"));
      const rankingPage = await fetch(origin + "/admin/convocacoes?ordenar=assistencias", { headers: admin.headers });
      assert.equal(rankingPage.status, 200);
      const rankingHtml = await rankingPage.text();
      const table = rankingHtml.match(/<tbody>(.*?)<\/tbody>/s)?.[1];
      assert.ok(table);
      assert.match(table, /FAKE Atleta B.*FAKE Atleta A/s);
      assert.ok(rankingHtml.includes("Gols + assistências"));
      const positionPage = await fetch(origin + "/admin/convocacoes?posicao=Atacante", { headers: admin.headers });
      assert.equal(positionPage.status, 200);
      const positionTable = (await positionPage.text()).match(/<tbody>(.*?)<\/tbody>/s)?.[1];
      assert.ok(positionTable?.includes("FAKE Atleta A") && !positionTable.includes("FAKE Atleta B"));
      const scorerPage = await fetch(origin + "/admin/artilharia?posicao=Atacante", { headers: admin.headers });
      assert.equal(scorerPage.status, 200);
      const scorerTable = (await scorerPage.text()).match(/<tbody>(.*?)<\/tbody>/s)?.[1];
      assert.ok(scorerTable?.includes("FAKE Atleta A") && !scorerTable.includes("FAKE Atleta B"));
    } finally {
      server.kill();
    }
  }
  assert.equal(await inviteAthlete(admin.headers, closed.id, individualA), "invalid");
  assert.equal(await inviteAthlete(admin.headers, finalized.id, individualA), "invalid");
  const mine = await athleteDashboard(playerA.headers, "");
  const other = await athleteDashboard(playerB.headers, "");
  assert.ok(mine && other);
  assert.equal(mine.invitations.length, 1);
  assert.equal(other.invitations.length, 1);
  const invitation = mine.invitations[0].id;
  assert.notEqual(invitation, other.invitations[0].id);
  assert.equal(await respondToInvitation(playerB.headers, invitation, "confirmed", "1"), "forbidden");
  assert.equal(await respondToInvitation(guest, invitation, "confirmed", "1"), "forbidden");
  assert.deepEqual((await Promise.all([
    respondToInvitation(playerA.headers, invitation, "confirmed", "1"),
    respondToInvitation(playerA.headers, invitation, "declined", "1"),
  ])).sort(), ["invalid", "saved"]);
  const { rows: [response] } = await db.query<{ response: string }>("SELECT response FROM club_invitation WHERE id = $1", [invitation]);
  const changed = response.response === "confirmed" ? "declined" : "confirmed";
  assert.equal(await respondToInvitation(playerA.headers, invitation, changed, "2"), "saved");
  const { rows: [audit] } = await db.query(`SELECT previous_response, new_response FROM club_invitation_audit
    WHERE invitation_id = $1 ORDER BY id DESC LIMIT 1`, [invitation]);
  assert.deepEqual(audit, { previous_response: response.response, new_response: changed });
  await db.query("UPDATE club_match SET status = 'postponed' WHERE id = $1", [upcoming.id]);
  assert.equal(await respondToInvitation(playerA.headers, invitation, response.response, "3"), "invalid");
  await db.query("UPDATE club_match SET status = 'confirmed', starts_at = clock_timestamp() WHERE id = $1", [upcoming.id]);
  assert.equal(await respondToInvitation(playerA.headers, invitation, response.response, "3"), "invalid");
  assert.equal((await athleteDashboard(playerA.headers, ""))?.invitations[0].open, false);

  assert.deepEqual((await athleteDashboard(playerA.headers, season.id))?.stats, { goals: 1, assists: 0, yellow: 1, red: 0 });
  assert.deepEqual((await athleteDashboard(playerB.headers, season.id))?.stats, { goals: 0, assists: 1, yellow: 0, red: 0 });
  assert.deepEqual((await athleteDashboard(playerA.headers, another.id))?.stats, { goals: 0, assists: 0, yellow: 0, red: 0 });
  const view = await attendanceAdmin(admin.headers, season.id);
  assert.deepEqual(view?.ranking.map((item) => item.id), [individualA, individualB]);
  assert.equal(view?.invitations.find((item) => item.id === invitation)?.response, changed);
});
