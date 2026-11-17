import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { POST } from "../src/app/api/auth/[...all]/route";
import { database } from "../src/lib/db";
import { issueInvitation, redeemInvitation } from "../src/lib/invitations";
import { adminRegistry, ownRegistry, saveRegistry } from "../src/lib/registry";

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
  for (const migration of ["0001-identidade.sql", "0002-cadastros.sql"]) {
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
  assert.equal(await save({ operation: "opponent", label: "FAKE Adversário", city: "FAKE Cidade" }), "saved");
  const registry = await adminRegistry(admin.headers);
  assert.ok(registry);
  assert.equal(registry.seasons[0].ends_on, "2027-02-01");
  assert.equal(await save({ operation: "opponent", id: registry.opponents[0].id, label: registry.opponents[0].name, archived: "on" }), "saved");
  assert.equal((await adminRegistry(admin.headers))?.opponents[0].archived, true);
  const { rows: [audit] } = await database().query("SELECT count(*)::int AS total, count(DISTINCT actor_id)::int AS actors FROM club_registry_audit");
  assert.deepEqual(audit, { total: 12, actors: 1 });
});
