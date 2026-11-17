import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { identityAuth } from "./auth";
import { transaction } from "./db";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function issueInvitation(emailInput: string, actorId: string | null) {
  const email = emailInput.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const token = randomBytes(32).toString("base64url");
  const inviteId = randomUUID();

  return transaction(async (client) => {
    if (actorId === null) {
      await client.query("SELECT pg_advisory_xact_lock(19230701)");
      const administratorExists = await client.query(
        `SELECT 1 FROM "user" WHERE club_role = 'admin'
         UNION ALL SELECT 1 FROM identity_invite
          WHERE club_role = 'admin' AND used_at IS NULL AND expires_at > now()`,
      );
      if (administratorExists.rowCount) return null;
    }

    const existing = await client.query('SELECT 1 FROM "user" WHERE email = $1', [email]);
    if (existing.rowCount) return null;
    await client.query(
      `INSERT INTO identity_invite (id, token_hash, email, club_role, expires_at)
       VALUES ($1, $2, $3, $4, now() + interval '24 hours')`,
      [inviteId, hashToken(token), email, actorId === null ? "admin" : "member"],
    );
    await client.query("INSERT INTO identity_audit (actor_id, action, target_id) VALUES ($1, 'invite', $2)", [
      actorId, inviteId,
    ]);
    return token;
  });
}

export async function redeemInvitation(token: string, nameInput: string, password: string) {
  const name = nameInput.trim();
  if (!/^[A-Za-z0-9_-]{43}$/.test(token) ||
      name.length < 2 || name.length > 120 || password.length < 12 || password.length > 128) {
    return false;
  }

  return transaction(async (client) => {
    const invite = await client.query<{ id: string; email: string; club_role: string }>(
      `SELECT id, email, club_role FROM identity_invite
        WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() FOR UPDATE`,
      [hashToken(token)],
    );
    if (!invite.rows[0]) return false;

    const { id, email, club_role: role } = invite.rows[0];
    const userId = randomUUID();
    const auth = await identityAuth().$context;
    const passwordHash = await auth.password.hash(password);
    const created = await client.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt", club_role)
       VALUES ($1, $2, $3, true, now(), now(), $4) ON CONFLICT (email) DO NOTHING`,
      [userId, name, email, role],
    );
    if (!created.rowCount) return false;
    await client.query(
      `INSERT INTO account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
       VALUES ($1, $2, 'credential', $2, $3, now(), now())`,
      [randomUUID(), userId, passwordHash],
    );
    await client.query("UPDATE identity_invite SET used_at = now() WHERE id = $1", [id]);
    await client.query("INSERT INTO identity_audit (actor_id, action, target_id) VALUES ($1, 'activate', $1)", [userId]);
    return true;
  });
}
