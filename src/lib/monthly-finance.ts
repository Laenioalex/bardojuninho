import "server-only";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { database, transaction } from "./db";
import { financeAccess } from "./finance-access";
import { cents } from "./finance";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const field = (data: FormData, key: string) => typeof data.get(key) === "string" ? String(data.get(key)).trim() : "";

function validDay(input: string) {
  if (!/^(?!0000)\d{4}-\d\d-\d\d$/.test(input)) return false;
  const value = new Date(input);
  return Number.isFinite(value.valueOf()) && value.toISOString().slice(0,10) === input;
}

function month(input: string) {
  return /^\d{4}-\d\d$/.test(input) && validDay(input+"-01");
}

async function createRule(client: PoolClient, id: string, actorId: string, data: FormData) {
  const membership = field(data,"membership");
  const category = field(data,"category");
  const effective = field(data,"month");
  const amount = cents(field(data,"amount"));
  const due = field(data,"due_day");
  const partial = field(data,"partial");
  if (!uuid.test(membership) || !uuid.test(category) || !month(effective) || !amount ||
      !/^\d{1,2}$/.test(due) || Number(due) < 1 || Number(due) > 28 || !["full","skip"].includes(partial)) return false;
  const conflict = await client.query("SELECT 1 FROM finance_fee_rule WHERE membership_type_id = $1 AND effective_month >= $2", [membership,effective+"-01"]);
  if (conflict.rowCount) return false;
  const inserted = await client.query(`INSERT INTO finance_fee_rule
    (id,membership_type_id,category_id,amount_cents,effective_month,due_day,partial_policy,actor_id)
    SELECT $1,t.id,c.id,$4,$5,$6,$7,$8 FROM club_membership_type t CROSS JOIN finance_category c
    WHERE t.id = $2 AND c.id = $3 AND c.kind = 'receivable'`,
    [id,membership,category,amount.toString(),effective+"-01",due,partial,actorId]);
  return Boolean(inserted.rowCount);
}

async function generate(client: PoolClient, actorId: string, data: FormData) {
  const membershipType = field(data,"membership");
  const competence = field(data,"month");
  if (!uuid.test(membershipType) || !month(competence)) return false;
  const start = competence+"-01";
  const { rows: [rule] } = await client.query<{
    id: string; category_id: string; amount_cents: string; due_day: number; partial_policy: string;
  }>(`SELECT id,category_id,amount_cents,due_day,partial_policy FROM finance_fee_rule
    WHERE membership_type_id = $1 AND effective_month <= $2 ORDER BY effective_month DESC LIMIT 1`,
    [membershipType,start]);
  if (!rule) return false;
  const { rows: candidates } = await client.query<{ id: string; person_id: string; name: string }>(
    `SELECT m.id,m.person_id,p.name FROM club_membership m JOIN club_person p ON p.id = m.person_id
    WHERE m.type_id = $1 AND m.starts_on < $2::date + interval '1 month'
      AND (m.ends_on IS NULL OR m.ends_on > $2::date)
      AND ($3 = 'full' OR (m.starts_on <= $2::date AND
        (m.ends_on IS NULL OR m.ends_on >= ($2::date + interval '1 month')::date)))
      AND NOT EXISTS (SELECT 1 FROM finance_fee_charge f WHERE f.membership_id = m.id AND f.month = $2::date)
    ORDER BY m.id FOR SHARE OF m,p`, [membershipType,start,rule.partial_policy]);
  // Vínculos da mesma pessoa na mesma categoria e competência requerem revisão manual.
  if (new Set(candidates.map((candidate)=>candidate.person_id)).size !== candidates.length) return false;
  const existingPeople = await client.query(`SELECT 1 FROM finance_fee_charge f
    JOIN club_membership m ON m.id = f.membership_id
    WHERE f.month = $1 AND m.type_id = $2 AND f.person_id = ANY($3::uuid[]) LIMIT 1`,
    [start,membershipType,candidates.map((candidate)=>candidate.person_id)]);
  if (existingPeople.rowCount) return false;
  for (const candidate of candidates) {
    const title = randomUUID();
    const due = competence+"-"+String(rule.due_day).padStart(2,"0");
    await client.query(`INSERT INTO finance_title
      (id,category_id,kind,counterparty,description,amount_cents,issued_on,due_on,created_by)
      VALUES ($1,$2,'receivable',$3,$4,$5,(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date,$6,$7)`,
      [title,rule.category_id,candidate.name,"Mensalidade "+competence,rule.amount_cents,due,actorId]);
    await client.query(`INSERT INTO finance_fee_charge (title_id,membership_id,person_id,rule_id,month)
      VALUES ($1,$2,$3,$4,$5)`, [title,candidate.id,candidate.person_id,rule.id,start]);
  }
  return true;
}

async function reconcile(client: PoolClient, id: string, actorId: string, data: FormData) {
  const account = field(data,"account");
  const day = field(data,"date");
  const observed = field(data,"observed");
  const reason = field(data,"reason");
  if (!uuid.test(account) || !validDay(day) || !/^-?\d{1,14}(,\d{1,2})?$/.test(observed) || !reason || reason.length > 500) return false;
  const absolute = observed.replace("-","");
  const amount = absolute === "0" || /^0,0{1,2}$/.test(absolute) ? 0n : cents(absolute);
  if (amount === null) return false;
  const value = observed.startsWith("-") ? -amount : amount;
  const recorded = await client.query(`INSERT INTO finance_reconciliation
    (id,actor_id,account_id,through_on,expected_cents,observed_cents,reason)
    SELECT $1,$2,a.id,$4,coalesce(sum(e.amount_cents),0),$5,$6
    FROM finance_account a LEFT JOIN finance_entry e ON e.account_id = a.id AND e.occurred_on <= $4::date
    WHERE a.id = $3 GROUP BY a.id`, [id,actorId,account,day,value.toString(),reason]);
  return Boolean(recorded.rowCount);
}

export async function saveMonthlyFinance(headers: Headers, data: FormData) {
  const actor = await financeAccess(headers);
  if (!actor?.verified || !actor.enrolled || !actor.permissions.includes("treasury")) return "forbidden";
  if (!(data instanceof FormData)) return "invalid";
  const id = field(data,"id");
  const kind = field(data,"operation");
  if (!uuid.test(id) || !["rule","generate","reconcile"].includes(kind)) return "invalid";
  const payload: Record<string,string> = {};
  for (const [key,value] of data.entries()) {
    if (key.startsWith("$ACTION")) continue;
    if (typeof value !== "string" || value.length > 1000) return "invalid";
    payload[key] = value.trim();
  }
  return transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(19230601)");
    const permission = await client.query(`SELECT 1 FROM finance_permission p JOIN "user" u ON u.id = p.user_id
      WHERE p.user_id = $1 AND p.permission = 'treasury' AND u.club_status = 'active' FOR SHARE OF p,u`, [actor.id]);
    if (!permission.rowCount) return "forbidden";
    const { rows: [existing] } = await client.query<{ same: boolean }>(
      "SELECT actor_id = $2 AND kind = $3 AND payload = $4::jsonb AS same FROM finance_period_action WHERE id = $1",
      [id,actor.id,kind,JSON.stringify(payload)]);
    if (existing) return existing.same ? "saved" : "invalid";
    await client.query("SAVEPOINT period_action");
    const done = kind === "rule" ? await createRule(client,id,actor.id,data)
      : kind === "generate" ? await generate(client,actor.id,data) : await reconcile(client,id,actor.id,data);
    if (!done) {
      await client.query("ROLLBACK TO SAVEPOINT period_action");
      return "invalid";
    }
    await client.query("INSERT INTO finance_period_action (id,actor_id,kind,payload) VALUES ($1,$2,$3,$4)",
      [id,actor.id,kind,JSON.stringify(payload)]);
    return "saved";
  });
}

export async function monthlyDashboard(headers: Headers) {
  const actor = await financeAccess(headers);
  if (!actor?.enrolled || !actor.verified) return null;
  const [types,categories,rules,conferences] = await Promise.all([
    database().query<{ id: string; label: string }>("SELECT id,label FROM club_membership_type ORDER BY label"),
    database().query<{ id: string; name: string }>("SELECT id,name FROM finance_category WHERE kind = 'receivable' ORDER BY name"),
    database().query<{ id: string; label: string; amount_cents: string; month: string; due_day: number; partial_policy: string }>(
      `SELECT r.id,t.label,r.amount_cents,to_char(r.effective_month,'YYYY-MM') AS month,r.due_day,r.partial_policy
      FROM finance_fee_rule r JOIN club_membership_type t ON t.id = r.membership_type_id ORDER BY r.effective_month DESC,t.label`),
    database().query<{ id: string; name: string; day: string; expected: string; observed: string; difference: string; reason: string; changed: boolean }>(
      `SELECT r.id,a.name,r.through_on::text AS day,r.expected_cents::text AS expected,r.observed_cents::text AS observed,
      (r.observed_cents-r.expected_cents)::text AS difference,r.reason,
      r.expected_cents <> coalesce((SELECT sum(e.amount_cents) FROM finance_entry e
        WHERE e.account_id = r.account_id AND e.occurred_on <= r.through_on),0) AS changed
      FROM finance_reconciliation r JOIN finance_account a ON a.id = r.account_id ORDER BY r.created_at DESC,r.id LIMIT 50`),
  ]);
  return { actor,types:types.rows,categories:categories.rows,rules:rules.rows,conferences:conferences.rows };
}
