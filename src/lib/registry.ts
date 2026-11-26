import "server-only";
import { brazilianStates } from "./locations";
import { readCrest } from "./team-crest";

import type { PoolClient } from "pg";
import { administrator, currentAccount } from "./access";
import { database, transaction } from "./db";

type Person = {
  id: string;
  name: string;
  account_id: string | null;
  athlete: boolean;
  sporting_name: string | null;
  position: string | null;
  shirt_number: number | null;
};

type Membership = { id: string; person_id: string; label: string; starts_on: string; ends_on: string | null };
type Choice = { id: string; label: string };
type AccountChoice = Choice & { active: boolean };
type Season = Choice & { starts_on: string; ends_on: string; archived: boolean };
type Opponent = { id: string; name: string; city: string | null; neighborhood: string | null; state: string | null; archived: boolean };

const personQuery = `SELECT p.id, p.name, p.account_id, (a.person_id IS NOT NULL) AS athlete,
  a.sporting_name, a.position, a.shirt_number
  FROM club_person p LEFT JOIN club_athlete a ON a.person_id = p.id`;
const membershipQuery = `SELECT m.id, m.person_id, t.label, m.starts_on::text, m.ends_on::text
  FROM club_membership m JOIN club_membership_type t ON t.id = m.type_id`;

export async function ownRegistry(requestHeaders: Headers) {
  const account = await currentAccount(requestHeaders);
  if (!account) return null;
  const { rows: [person] } = await database().query<Omit<Person, "account_id">>(
    `SELECT p.id, p.name, (a.person_id IS NOT NULL) AS athlete, a.sporting_name, a.position, a.shirt_number
       FROM club_person p LEFT JOIN club_athlete a ON a.person_id = p.id WHERE p.account_id = $1`,
    [account.id],
  );
  if (!person) return null;
  const { rows: memberships } = await database().query<Membership>(
    `${membershipQuery} JOIN club_person p ON p.id = m.person_id
      WHERE p.id = $1 AND p.account_id = $2 ORDER BY m.starts_on DESC`,
    [person.id, account.id],
  );
  return { person, memberships };
}

export async function adminRegistry(requestHeaders: Headers) {
  if (!await administrator(requestHeaders)) return null;
  const db = database();
  const [people, accounts, types, memberships, seasons, opponents] = await Promise.all([
    db.query<Person>(`${personQuery} ORDER BY p.name, p.id`),
    db.query<AccountChoice>(`SELECT id, email AS label, club_status = 'active' AS active FROM "user"
       WHERE club_role = 'member' ORDER BY email`),
    db.query<Choice>("SELECT id, label FROM club_membership_type ORDER BY label"),
    db.query<Membership>(`${membershipQuery} ORDER BY m.starts_on DESC`),
    db.query<Season>("SELECT id, label, starts_on::text, ends_on::text, archived FROM club_season ORDER BY starts_on DESC, label"),
    db.query<Opponent>("SELECT id, name, city, neighborhood, state, archived FROM club_opponent ORDER BY name, id"),
  ]);
  return { people: people.rows, accounts: accounts.rows, types: types.rows, memberships: memberships.rows, seasons: seasons.rows, opponents: opponents.rows };
}

function text(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function validDate(value: string) {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

async function savePerson(client: PoolClient, data: FormData) {
  const id = text(data, "id");
  const name = text(data, "name");
  const accountId = text(data, "account_id") || null;
  const isAthlete = data.get("athlete") === "on";
  const sportingName = text(data, "sporting_name");
  const position = text(data, "position");
  const shirt = text(data, "shirt_number");
  if ((id && !uuid.test(id)) || name.length < 2 || name.length > 120 ||
      sportingName.length > 120 || position.length > 80 ||
      (shirt && (!/^\d{1,10}$/.test(shirt) || Number(shirt) > 2_147_483_647))) return null;

  if (accountId) {
    const result = await client.query(
      `SELECT 1 FROM "user" u WHERE u.id = $1 AND u.club_role = 'member' AND
        (u.club_status = 'active' OR EXISTS (
          SELECT 1 FROM club_person p WHERE p.id = $2 AND p.account_id = u.id
        )) FOR SHARE OF u`,
      [accountId, id || null],
    );
    if (!result.rowCount) return null;
  }

  const { rows: [person] } = id
    ? await client.query<{ id: string }>(
      "UPDATE club_person SET name = $1, account_id = $2 WHERE id = $3 RETURNING id",
      [name, accountId, id],
    )
    : await client.query<{ id: string }>(
      "INSERT INTO club_person (name, account_id) VALUES ($1, $2) RETURNING id",
      [name, accountId],
    );
  if (!person) return null;
  if (isAthlete) {
    await client.query(
      `INSERT INTO club_athlete (person_id, sporting_name, position, shirt_number) VALUES ($1, $2, $3, $4)
       ON CONFLICT (person_id) DO UPDATE SET sporting_name = EXCLUDED.sporting_name,
       position = EXCLUDED.position, shirt_number = EXCLUDED.shirt_number`,
      [person.id, sportingName || null, position || null, shirt ? Number(shirt) : null],
    );
  }
  return person.id;
}

async function changeMembership(client: PoolClient, data: FormData) {
  const personId = text(data, "person_id");
  const previousId = text(data, "previous_id");
  const selection = text(data, "type_id");
  if (!selection) return null;
  const typeId = selection === "end" ? "" : selection;
  const effective = text(data, "effective");
  if (!uuid.test(personId) || (previousId && !uuid.test(previousId)) ||
      (typeId && !uuid.test(typeId)) || (!typeId && !previousId) || !validDate(effective)) return null;
  const person = await client.query("SELECT id FROM club_person WHERE id = $1 FOR UPDATE", [personId]);
  if (!person.rowCount) return null;
  if (typeId) {
    const category = await client.query(
      `SELECT 1 FROM club_membership_type t WHERE t.id = $1 AND NOT EXISTS (
        SELECT 1 FROM club_membership m WHERE m.person_id = $2 AND m.type_id = t.id
        AND (m.ends_on IS NULL OR m.ends_on > $3)
      )`,
      [typeId, personId, effective],
    );
    if (!category.rowCount) return null;
  }
  if (previousId) {
    const ended = await client.query(
      `UPDATE club_membership SET ends_on = $1
        WHERE id = $2 AND person_id = $3 AND ends_on IS NULL AND starts_on < $1`,
      [effective, previousId, personId],
    );
    if (!ended.rowCount) return null;
  }
  if (!typeId) return previousId;
  const { rows: [membership] } = await client.query<{ id: string }>(
    "INSERT INTO club_membership (person_id, type_id, starts_on) VALUES ($1, $2, $3) RETURNING id",
    [personId, typeId, effective],
  );
  return membership.id;
}

async function saveCatalog(client: PoolClient, operation: string, data: FormData) {
  const id = text(data, "id");
  const label = text(data, "label");
  const archived = data.get("archived") === "on";
  if (id && !uuid.test(id)) return null;
  if (operation === "category" && label && label.length <= 80) {
    const { rows: [category] } = await client.query<{ id: string }>(
      "INSERT INTO club_membership_type (label) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id", [label],
    );
    return category?.id ?? null;
  }
  if (operation === "season" && label && label.length <= 100) {
    const start = text(data, "starts_on");
    const end = text(data, "ends_on");
    if (!validDate(start) || !validDate(end) || end < start) return null;
    const { rows: [season] } = id
      ? await client.query<{ id: string }>(
        "UPDATE club_season SET label = $1, starts_on = $2, ends_on = $3, archived = $4 WHERE id = $5 RETURNING id",
        [label, start, end, archived, id],
      )
      : await client.query<{ id: string }>(
        "INSERT INTO club_season (label, starts_on, ends_on, archived) VALUES ($1, $2, $3, $4) RETURNING id",
        [label, start, end, archived],
      );
    return season?.id ?? null;
  }
  if (operation === "opponent" && label.length >= 2 && label.length <= 120) {
    const file = data.get("crest");
    const upload = file instanceof File && file.size > 0;
    const crest = upload ? await readCrest(file) : null;
    if (upload && !crest) return null;
    const city = text(data, "city") || null;
    const neighborhood = text(data, "neighborhood") || null;
    const state = text(data, "state") || null;
    if ((city?.length ?? 0) > 100 || (neighborhood?.length ?? 0) > 100 || (state && !brazilianStates.includes(state))) return null;
    const { rows: [opponent] } = id
      ? await client.query<{ id: string }>(
        "UPDATE club_opponent SET name = $1, city = $2, neighborhood = $3, archived = $4, state = CASE WHEN $7 THEN $5 ELSE state END WHERE id = $6 RETURNING id",
        [label, city, neighborhood, archived, state, id, data.has("state")],
      )
      : await client.query<{ id: string }>(
        "INSERT INTO club_opponent (name, city, neighborhood, archived, state) VALUES ($1, $2, $3, $4, $5) RETURNING id",
        [label, city, neighborhood, archived, state],
      );
    if (opponent && crest) {
      await client.query(`INSERT INTO club_opponent_crest (opponent_id, image_type, image_data) VALUES ($1,$2,$3)
        ON CONFLICT (opponent_id) DO UPDATE SET image_type = EXCLUDED.image_type, image_data = EXCLUDED.image_data`,
        [opponent.id, crest.type, crest.bytes]);
    }
    return opponent?.id ?? null;
  }
  return null;
}

export async function saveRegistry(requestHeaders: Headers, data: FormData) {
  const actor = await administrator(requestHeaders);
  if (!actor) return "forbidden";
  const operation = text(data, "operation");
  try {
    return await transaction(async (client) => {
      const target = operation === "person" ? await savePerson(client, data)
        : operation === "membership" ? await changeMembership(client, data)
        : await saveCatalog(client, operation, data);
      if (!target) return "invalid";
      await client.query("INSERT INTO club_registry_audit (actor_id, operation, target_id) VALUES ($1, $2, $3)", [
        actor.id, operation, target,
      ]);
      return "saved";
    });
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === "23505") return "invalid";
    throw error;
  }
}
