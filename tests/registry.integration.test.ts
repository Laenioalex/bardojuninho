import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { after, test } from "node:test";
import { POST } from "../src/app/api/auth/[...all]/route";
import { database } from "../src/lib/db";
import { issueInvitation, redeemInvitation } from "../src/lib/invitations";
import { adminRegistry, ownRegistry, saveRegistry } from "../src/lib/registry";
import { neutralMatchAdmin, saveNeutralMatch } from "../src/lib/neutral-matches";
import { opponentCrest } from "../src/lib/team-crest";

const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
assert.ok(url?.pathname === "/bar_juninho_registry_test" &&
  ["127.0.0.1", "localhost"].includes(url.hostname), "Use o PostgreSQL isolado bar_juninho_registry_test em loopback.");
const origin = "http://127.0.0.1:3224";
process.env.BETTER_AUTH_URL = origin;
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");

after(async () => database().end());

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

async function createAccount(email: string, actor: string | null, address: string) {
  const password = randomBytes(20).toString("hex");
  const code = await issueInvitation(email, actor);
  assert.ok(code);
  assert.ok(await redeemInvitation(code, "FAKE Conta", password));
  const { rows: [account] } = await database().query<{ id: string }>('SELECT id FROM "user" WHERE email = $1', [email]);
  const requestHeaders = new Headers({
    origin, "Content-Type": "application/json", "x-forwarded-for": address,
  });
  const response = await POST(new Request(`${origin}/api/auth/sign-in/email`, {
    method: "POST", headers: requestHeaders, body: JSON.stringify({ email, password }),
  }), { params: Promise.resolve({ all: ["sign-in", "email"] }) });
  assert.equal(response.status, 200);
  const cookies = response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
  assert.ok(cookies);
  return { id: account.id, headers: new Headers({ cookie: cookies }) };
}

test("cadastros internos, autorização por objeto e histórico de vínculo", async () => {
  const migrations = process.env.NEUTRAL_HTTP_TEST === "1"
    ? (await readdir("db/migrations")).filter((name) => name.endsWith(".sql")).sort()
    : ["0001-identidade.sql", "0002-cadastros.sql", "0010-uf-adversarios.sql", "0012-jogos-entre-times.sql"];
  for (const migration of migrations) {
    await database().query(await readFile(`db/migrations/${migration}`, "utf8"));
  }
  const visitor = new Headers();
  const admin = await createAccount("fake-registry-admin@example.test", null, "192.0.2.11");
  const memberA = await createAccount("fake-registry-a@example.test", admin.id, "192.0.2.12");
  const memberB = await createAccount("fake-registry-b@example.test", admin.id, "192.0.2.13");
  const person = { operation: "person", name: "FAKE Pessoa Homônima" };
  for (const headers of [visitor, admin.headers, memberA.headers]) {
    assert.equal(await adminRegistry(headers), null);
    assert.equal(await saveRegistry(headers, form(person)), "forbidden");
  }
  assert.equal(await ownRegistry(visitor), null);
  assert.equal(await ownRegistry(memberA.headers), null);

  // Fixture de sessão verificada. O fluxo real de MFA é exercitado em identity.integration.test.ts.
  await database().query('UPDATE "user" SET "twoFactorEnabled" = true WHERE id = $1', [admin.id]);
  await database().query('UPDATE session SET "mfaVerified" = true WHERE "userId" = $1', [admin.id]);
  const save = (fields: Record<string, string>) => saveRegistry(admin.headers, form(fields));
  assert.equal(await save({ ...person, account_id: memberA.id, athlete: "on", sporting_name: "FAKE A", shirt_number: "0" }), "saved");
  assert.equal(await save({ ...person, account_id: memberB.id }), "saved");
  assert.equal(await save({ ...person, account_id: memberA.id }), "invalid");
  assert.equal(await save({ ...person, account_id: admin.id }), "invalid");
  assert.equal(await save({ ...person, athlete: "on", shirt_number: "-1" }), "invalid");
  const first = await ownRegistry(memberA.headers);
  const second = await ownRegistry(memberB.headers);
  assert.ok(first && second);
  assert.equal(first.person.name, second.person.name);
  assert.notEqual(first.person.id, second.person.id);
  assert.equal(first.person.shirt_number, 0);
  assert.equal(second.person.sporting_name, null);
  assert.equal(await saveRegistry(memberB.headers, form({ ...person, id: first.person.id })), "forbidden");

  assert.equal(await save({ operation: "category", label: "FAKE Categoria A" }), "saved");
  assert.equal(await save({ operation: "category", label: "FAKE Categoria B" }), "saved");
  assert.equal(await save({ operation: "category", label: "fake categoria a" }), "invalid");
  const catalog = await adminRegistry(admin.headers);
  assert.ok(catalog);
  const [typeA, typeB] = catalog.types;
  const update = { operation: "membership", person_id: first.person.id };
  assert.equal(await save({ ...update, type_id: typeA.id, effective: "2026-12-01" }), "saved");
  const before = await ownRegistry(memberA.headers);
  assert.ok(before?.memberships[0]);
  const transition = { ...update, previous_id: before.memberships[0].id, type_id: typeB.id, effective: "2027-01-05" };
  assert.deepEqual((await Promise.all([save(transition), save(transition)])).sort(), ["invalid", "saved"]);
  const afterTransition = await ownRegistry(memberA.headers);
  assert.ok(afterTransition?.memberships[0]);
  const end = { ...update, previous_id: afterTransition.memberships[0].id, type_id: "end", effective: "2027-02-01" };
  assert.equal(await save({ ...end, person_id: second.person.id }), "invalid");
  assert.equal(await save(end), "saved");
  assert.equal(await save({ ...update, type_id: typeA.id, effective: "2027-01-01" }), "invalid");
  assert.deepEqual((await ownRegistry(memberA.headers))?.memberships.map(({ label, starts_on, ends_on }) => ({
    label, starts_on, ends_on,
  })), [
    { label: typeB.label, starts_on: "2027-01-05", ends_on: "2027-02-01" },
    { label: typeA.label, starts_on: "2026-12-01", ends_on: "2027-01-05" },
  ]);
  assert.deepEqual((await ownRegistry(memberB.headers))?.memberships, []);
  assert.equal(await save({ ...update, person_id: second.person.id, type_id: typeA.id, effective: "2027-01-20" }), "saved");
  assert.equal(await save({ ...update, person_id: second.person.id, type_id: typeB.id, effective: "2027-01-20" }), "saved");
  assert.equal((await ownRegistry(memberB.headers))?.memberships.length, 2);
  assert.equal(await save({ operation: "season", label: "FAKE Temporada", starts_on: "2026-12-01", ends_on: "2027-02-01" }), "saved");
  assert.equal(await save({ operation: "season", label: "FAKE Data inválida", starts_on: "2027-02-30", ends_on: "2027-03-03" }), "invalid");
  assert.equal(await save({ operation: "opponent", label: "FAKE Adversário", state: "XX" }), "invalid");
  assert.equal(await save({ operation: "opponent", label: "FAKE Adversário", city: "FAKE Cidade", state: "SP" }), "saved");
  const registry = await adminRegistry(admin.headers);
  assert.ok(registry);
  assert.equal(registry.seasons[0].ends_on, "2027-02-01");
  assert.equal(await save({ operation: "opponent", id: registry.opponents[0].id, label: registry.opponents[0].name, archived: "on" }), "saved");
  assert.equal((await adminRegistry(admin.headers))?.opponents[0].archived, true);
  assert.equal((await adminRegistry(admin.headers))?.opponents[0].state, "SP");
  const { rows: [audit] } = await database().query("SELECT count(*)::int AS total, count(DISTINCT actor_id)::int AS actors FROM club_registry_audit");
  assert.deepEqual(audit, { total: 12, actors: 1 });

  const upload = form({ operation: "opponent", label: "FAKE Time A" });
  upload.set("crest", new File(["<svg></svg>"], "escudo.png", { type: "image/png" }));
  assert.equal(await saveRegistry(admin.headers, upload), "invalid");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jcdsAAAAASUVORK5CYII=", "base64");
  upload.set("crest", new File([new Uint8Array(png)], "escudo.png", { type: "image/png" }));
  assert.equal(await saveRegistry(admin.headers, upload), "saved");
  assert.equal(await save({ operation: "opponent", label: "FAKE Time B" }), "saved");
  const catalogAfterUpload = await neutralMatchAdmin(admin.headers);
  const home = catalogAfterUpload?.teams.find((team) => team.name === "FAKE Time A");
  const away = catalogAfterUpload?.teams.find((team) => team.name === "FAKE Time B");
  assert.ok(home?.crest && away && !away.crest);
  assert.equal(await opponentCrest(memberA.headers, home.id), null);
  assert.deepEqual((await opponentCrest(admin.headers, home.id))?.image_data, png);
  assert.equal(await neutralMatchAdmin(memberA.headers), null);

  const fixture = { operation: "create", home: home.id, away: away.id, starts_at: "2025-03-01T14:00" };
  const neutral = (fields: Record<string, string>) => saveNeutralMatch(admin.headers, form(fields));
  assert.equal(await saveNeutralMatch(memberA.headers, form(fixture)), "forbidden");
  assert.equal(await neutral({ ...fixture, away: home.id }), "invalid");
  assert.equal(await neutral(fixture), "saved");
  assert.equal(await neutral(fixture), "invalid");
  const game = (await neutralMatchAdmin(admin.headers))?.matches[0];
  assert.ok(game);
  assert.equal(game.starts_at.toISOString(), "2025-03-01T17:00:00.000Z");
  assert.equal(game.home_score, null);
  assert.equal(await neutral({ operation: "goal", id: game.id, version: "1", side: "home", minute: "12" }), "saved");
  assert.equal(await neutral({ operation: "stats", id: game.id, version: "2", home_score: "0", away_score: "0" }), "invalid");
  assert.equal(await neutral({ operation: "stats", id: game.id, version: "2", home_score: "1", away_score: "0", home_shots: "7", away_fouls: "0" }), "saved");
  assert.equal(await neutral({ operation: "goal", id: game.id, version: "3", side: "home", scorer: "FAKE Atleta" }), "invalid");
  const updated = await neutralMatchAdmin(admin.headers);
  assert.deepEqual([updated?.matches[0].home_score, updated?.matches[0].away_score, updated?.matches[0].home_shots, updated?.matches[0].away_fouls], [1, 0, 7, 0]);
  assert.deepEqual([updated?.goals[0].scorer, updated?.goals[0].minute], [null, 12]);
  const { rows: [record] } = await database().query("SELECT count(*)::int AS total FROM club_neutral_audit WHERE match_id = $1", [game.id]);
  assert.equal(record.total, 3);
  if (process.env.NEUTRAL_HTTP_TEST === "1") {
    const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3224"], {
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, windowsHide: true, stdio: "ignore",
    });
    try {
      let ready = false;
      for (let attempt = 0; attempt < 40; attempt++) {
        try { ready = (await fetch(origin + "/entrar")).ok; if (ready) break; } catch {}
        await wait(200);
      }
      assert.ok(ready);
      const matchPath = origin + "/admin/jogos-entre-times";
      const crestPath = origin + "/admin/escudos/" + home.id;
      for (const [headers, status] of [[new Headers(), 307], [memberA.headers, 404]] as const) {
        const denied = await fetch(matchPath, { headers, redirect: "manual" });
        assert.equal(denied.status, status);
        if (status === 307) assert.equal(denied.headers.get("location"), "/entrar?destino=%2Fadmin%2Fjogos-entre-times");
        assert.equal((await fetch(crestPath, { headers })).status, 404);
      }
      const page = await fetch(matchPath, { headers: admin.headers });
      assert.equal(page.status, 200);
      const html = await page.text();
      for (const marker of ["FAKE Time A", "FAKE Time B", "club-neutral-compare-bars", "Autor não informado", "/admin/escudos/" + home.id]) {
        assert.ok(html.includes(marker), marker);
      }
      const navigation = html.match(/<nav class="panel club-admin-nav"[^>]*>.*?<\/nav>/s)?.[0];
      assert.ok(navigation);
      for (const group of ["Futebol", "Clube"]) assert.ok(navigation.includes(`aria-label="${group}"`));
      const links = [...navigation.matchAll(/href="([^"]+)"/g)].map(([, href]) => href);
      assert.deepEqual(links, [
        "/conta", "/admin", "/admin/partidas", "/admin/jogos-entre-times", "/admin/convocacoes",
        "/admin/artilharia", "/admin/cadastros", "/admin/contas", "/admin/comunicados",
      ]);
      for (const path of links) assert.equal((await fetch(origin + path, { headers: admin.headers })).status, 200, path);
      const registryPage = await fetch(origin + "/admin/cadastros", { headers: admin.headers });
      assert.equal(registryPage.status, 200);
      const registryHtml = await registryPage.text();
      const entry = await fetch(origin + "/admin/cadastros", { redirect: "manual" });
      assert.equal(entry.status, 307);
      assert.equal(entry.headers.get("location"), "/entrar?destino=%2Fadmin%2Fcadastros");
      const signIn = await fetch(origin + entry.headers.get("location"));
      assert.equal(signIn.status, 200);
      assert.match(await signIn.text(), /\/convite\?destino=%2Fadmin%2Fcadastros/);
      const accountPath = origin + "/conta?destino=%2Fadmin%2Fcadastros";
      const resume = await fetch(accountPath, { headers: admin.headers, redirect: "manual" });
      assert.equal(resume.status, 307);
      assert.equal(resume.headers.get("location"), "/admin/cadastros");
      assert.equal((await fetch(accountPath, { headers: memberA.headers, redirect: "manual" })).status, 200);
      assert.equal((await fetch(origin + "/conta?destino=https%3A%2F%2Fexample.test", { headers: admin.headers, redirect: "manual" })).status, 200);
      for (const section of ["pessoas", "vinculos", "temporadas", "adversarios"]) {
        assert.ok(registryHtml.includes(`href="#${section}"`));
        assert.ok(registryHtml.includes(`id="${section}"`));
      }
      const image = await fetch(crestPath, { headers: admin.headers });
      assert.equal(image.status, 200);
      assert.equal(image.headers.get("content-type"), "image/png");
      assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
      const selected = await fetch(matchPath + `?equipe=${home.id}&mes=2025-03&placar=registrado`, { headers: admin.headers });
      assert.equal(selected.status, 200);
      assert.match(await selected.text(), /club-neutral-compare-bars/);
      const pending = await fetch(matchPath + "?placar=pendente", { headers: admin.headers });
      assert.equal(pending.status, 200);
      const pendingHtml = await pending.text();
      assert.ok(pendingHtml.includes("Nenhum confronto corresponde aos filtros."));
      assert.ok(!pendingHtml.includes("club-neutral-compare-bars"));
    } finally {
      server.kill();
    }
  }
});
