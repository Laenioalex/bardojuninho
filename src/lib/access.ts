import "server-only";

import { identityAuth } from "./auth";
import { database, transaction } from "./db";

type Account = {
  id: string;
  name: string;
  email: string;
  club_role: "member" | "admin";
  enrolled: boolean;
  verified: boolean;
};

export async function currentAccount(headers: Headers): Promise<Account | null> {
  if (!headers.has("cookie")) return null;
  const identity = await identityAuth().api.getSession({
    headers,
    query: { disableCookieCache: true, disableRefresh: true },
  });
  if (!identity) return null;

  const result = await database().query<Account>(
    `SELECT u.id, u.name, u.email, u.club_role, coalesce(u."twoFactorEnabled", false) AS enrolled,
            s."mfaVerified" AS verified
       FROM session s JOIN "user" u ON u.id = s."userId"
      WHERE s.id = $1 AND u.id = $2 AND u.club_status = 'active' AND s."expiresAt" > now()`,
    [identity.session.id, identity.user.id],
  );
  return result.rows[0] ?? null;
}

export async function administrator(headers: Headers) {
  const account = await currentAccount(headers);
  return account?.club_role === "admin" && account.enrolled && account.verified ? account : null;
}

export async function suspendOrRevoke(actor: Account, targetId: string, operation: "suspend" | "revoke") {
  return transaction(async (client) => {
    const target = await client.query(
      `SELECT 1 FROM "user" WHERE id = $1 AND club_role = 'member' AND club_status = 'active' FOR UPDATE`,
      [targetId],
    );
    if (!target.rowCount) return false;
    if (operation === "suspend") {
      await client.query('UPDATE "user" SET club_status = \'suspended\' WHERE id = $1', [targetId]);
    }
    await client.query('DELETE FROM session WHERE "userId" = $1', [targetId]);
    await client.query("INSERT INTO identity_audit (actor_id, action, target_id) VALUES ($1, $2, $3)", [
      actor.id, operation, targetId,
    ]);
    return true;
  });
}
