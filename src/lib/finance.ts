import "server-only";
import type { PoolClient } from "pg";
import { financeAccess } from "./finance-access";
import { database, transaction } from "./db";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const text = (data: FormData, key: string) => typeof data.get(key) === "string" ? String(data.get(key)).trim() : "";

export function cents(input: string) {
  if (!/^\d{1,14}(,\d{1,2})?$/.test(input)) return null;
  const [whole, fraction = ""] = input.split(",");
  const value = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return value > 0n ? value : null;
}

export function brl(value: string) {
  const amount = BigInt(value);
  const absolute = amount < 0n ? -amount : amount;
  return `${amount < 0n ? "-" : ""}R$ ${(absolute / 100n).toLocaleString("pt-BR")},${String(absolute % 100n).padStart(2, "0")}`;
}

function date(value: string) {
  if (!/^(?!0000)\d{4}-\d\d-\d\d$/.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

const balanceSql = `t.amount_cents - coalesce((SELECT sum(s.amount_cents) FROM finance_settlement s
  WHERE s.title_id = t.id AND NOT EXISTS (SELECT 1 FROM finance_reversal r WHERE r.settlement_id = s.id)), 0)`;

export async function financeDashboard(headers: Headers) {
  const actor = await financeAccess(headers);
  if (!actor?.enrolled || !actor.verified) return null;
  const [accounts, categories, titles, settlements, operations] = await Promise.all([
    database().query<{ id: string; name: string; balance: string }>(`SELECT a.id, a.name,
      coalesce(sum(e.amount_cents),0)::text AS balance FROM finance_account a LEFT JOIN finance_entry e ON e.account_id = a.id
      GROUP BY a.id ORDER BY a.name`),
    database().query<{ id: string; name: string; kind: string }>("SELECT * FROM finance_category ORDER BY name"),
    database().query<{ id: string; kind: string; description: string; counterparty: string; due_on: string;
      amount_cents: string; balance: string; approved_by: string | null; created_by: string; overdue: boolean }>(
      `SELECT t.id,t.kind,t.description,t.counterparty,t.due_on::text,t.amount_cents,t.approved_by,t.created_by,
        (${balanceSql})::text AS balance,
        t.due_on < (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
          AND (${balanceSql}) > 0 AS overdue
        FROM finance_title t ORDER BY t.due_on,t.id`),
    database().query<{ id: string; description: string; amount_cents: string; paid_on: string; reversed: boolean }>(
      `SELECT s.id, t.description, s.amount_cents, s.paid_on::text,
       EXISTS (SELECT 1 FROM finance_reversal r WHERE r.settlement_id = s.id) AS reversed
       FROM finance_settlement s JOIN finance_title t ON t.id = s.title_id ORDER BY s.paid_on DESC, s.id`),
    database().query<{ id: string; kind: string; actor_id: string; occurred_at: Date }>(
      "SELECT id, kind, actor_id, occurred_at FROM finance_operation ORDER BY occurred_at DESC, id LIMIT 50"),
  ]);
  return { actor, accounts: accounts.rows, categories: categories.rows, titles: titles.rows,
    settlements: settlements.rows, operations: operations.rows };
}

async function entry(client: PoolClient, operation: string, account: string, amount: bigint, day: string) {
  await client.query("INSERT INTO finance_entry (operation_id,account_id,amount_cents,occurred_on) VALUES ($1,$2,$3,$4)",
    [operation, account, amount.toString(), day]);
}

async function execute(client: PoolClient, actor: string, id: string, kind: string, data: FormData) {
  const account = text(data, "account");
  const amount = cents(text(data, "amount"));
  const day = text(data, "date");
  if (kind === "account" || kind === "category") {
    const name = text(data, "name");
    const type = text(data, "type");
    if (!name || name.length > 100) return false;
    if (kind === "account" && (type === "cash" || type === "bank")) {
      await client.query("INSERT INTO finance_account (id,name,kind) VALUES ($1,$2,$3)", [id,name,type]);
      return true;
    }
    if (kind === "category" && (type === "receivable" || type === "payable")) {
      await client.query("INSERT INTO finance_category (id,name,kind) VALUES ($1,$2,$3)", [id,name,type]);
      return true;
    }
    return false;
  }
  if (kind === "title") {
    const category = text(data, "category");
    const counterparty = text(data, "counterparty");
    const description = text(data, "description");
    const due = text(data, "due");
    if (!uuid.test(category) || !amount || !date(day) || !date(due) ||
        !counterparty || counterparty.length > 120 || !description || description.length > 200) return false;
    const created = await client.query(`INSERT INTO finance_title
      (id,category_id,kind,counterparty,description,amount_cents,issued_on,due_on,created_by)
      SELECT $1,c.id,c.kind,$3,$4,$5,$6,$7,$8 FROM finance_category c WHERE c.id = $2`,
      [id,category,counterparty,description,amount.toString(),day,due,actor]);
    return Boolean(created.rowCount);
  }
  if (kind === "approve") {
    const title = text(data, "title");
    if (!uuid.test(title)) return false;
    return Boolean((await client.query(`UPDATE finance_title SET approved_by = $1
      WHERE id = $2 AND kind = 'payable' AND approved_by IS NULL AND created_by <> $1`, [actor,title])).rowCount);
  }
  if (kind === "settle") {
    const title = text(data, "title");
    const method = text(data, "method");
    if (!uuid.test(title) || !uuid.test(account) || !amount || !date(day) || !method || method.length > 80) return false;
    const { rows: [target] } = await client.query<{ kind: string; balance: string; approved_by: string | null }>(
      `SELECT t.kind,t.approved_by,(${balanceSql})::text AS balance FROM finance_title t WHERE id = $1`, [title]);
    if (!target || (target.kind === "payable" && !target.approved_by) || amount > BigInt(target.balance)) return false;
    if (!(await client.query("SELECT 1 FROM finance_account WHERE id = $1", [account])).rowCount) return false;
    await client.query(`INSERT INTO finance_settlement (id,title_id,account_id,amount_cents,paid_on,method)
      VALUES ($1,$2,$3,$4,$5,$6)`, [id,title,account,amount.toString(),day,method]);
    await entry(client,id,account,target.kind === "receivable" ? amount : -amount,day);
    return true;
  }
  if (kind === "reverse") {
    const settlement = text(data, "settlement");
    const reason = text(data, "reason");
    if (!uuid.test(settlement) || !reason || reason.length > 500 || !date(day)) return false;
    const { rows: [target] } = await client.query<{ account_id: string; amount: string }>(
      `SELECT e.account_id,e.amount_cents::text AS amount FROM finance_settlement s
       JOIN finance_entry e ON e.operation_id = s.id WHERE s.id = $1
       AND NOT EXISTS (SELECT 1 FROM finance_reversal r WHERE r.settlement_id = s.id)`, [settlement]);
    if (!target) return false;
    await client.query("INSERT INTO finance_reversal (id,settlement_id,reason) VALUES ($1,$2,$3)", [id,settlement,reason]);
    await entry(client,id,target.account_id,-BigInt(target.amount),day);
    return true;
  }
  if (kind !== "transfer" || !uuid.test(account) || !amount || !date(day)) return false;
  const destination = text(data, "destination");
  if (!uuid.test(destination) || account === destination) return false;
  const { rowCount } = await client.query("SELECT 1 FROM finance_account WHERE id = ANY($1::uuid[])", [[account,destination]]);
  if (rowCount !== 2) return false;
  await entry(client,id,account,-amount,day);
  await entry(client,id,destination,amount,day);
  return true;
}

export async function saveFinance(headers: Headers, data: FormData) {
  const actor = await financeAccess(headers);
  if (!actor?.enrolled || !actor.verified) return "forbidden";
  if (!(data instanceof FormData)) return "invalid";
  const kind = text(data,"operation");
  if (!actor.permissions.includes(kind === "approve" ? "approver" : "treasury")) return "forbidden";
  const id = text(data,"id");
  if (!uuid.test(id) || !["account","category","title","approve","settle","reverse","transfer"].includes(kind)) return "invalid";
  const payload: Record<string,string> = {};
  for (const [key,value] of data.entries()) {
    if (key.startsWith("$ACTION")) continue;
    if (typeof value !== "string" || value.length > 1000) return "invalid";
    payload[key] = value.trim();
  }
  return transaction(async (client) => {
    // Serializa operações financeiras desta primeira versão, inclusive retries.
    await client.query("SELECT pg_advisory_xact_lock(19230601)");
    const permission = await client.query(`SELECT 1 FROM finance_permission p JOIN "user" u ON u.id = p.user_id
      WHERE p.user_id = $1 AND p.permission = $2 AND u.club_status = 'active' FOR SHARE OF p,u`,
      [actor.id,kind === "approve" ? "approver" : "treasury"]);
    if (!permission.rowCount) return "forbidden";
    const { rows: [previous] } = await client.query<{ same: boolean }>(
      "SELECT actor_id = $2 AND kind = $3 AND payload = $4::jsonb AS same FROM finance_operation WHERE id = $1",
      [id,actor.id,kind,JSON.stringify(payload)]);
    if (previous) return previous.same ? "saved" : "invalid";
    await client.query("SAVEPOINT operation");
    await client.query("INSERT INTO finance_operation (id,actor_id,kind,payload) VALUES ($1,$2,$3,$4)",
      [id,actor.id,kind,JSON.stringify(payload)]);
    if (!await execute(client,actor.id,id,kind,data)) {
      await client.query("ROLLBACK TO SAVEPOINT operation");
      return "invalid";
    }
    return "saved";
  });
}
