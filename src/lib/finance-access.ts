import "server-only";
import { currentAccount } from "./access";
import { database } from "./db";

export async function financeAccess(headers: Headers) {
  const account = await currentAccount(headers);
  if (!account) return null;
  const { rows: [schema] } = await database().query<{ available: boolean }>(
    "SELECT to_regclass('finance_permission') IS NOT NULL AS available",
  );
  if (!schema.available) return null;
  const { rows } = await database().query<{ permission: "treasury" | "approver" }>(
    "SELECT permission FROM finance_permission WHERE user_id = $1", [account.id],
  );
  if (!rows.length) return null;
  return { ...account, permissions: rows.map((row) => row.permission) };
}
