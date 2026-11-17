import "server-only";
import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { database, transaction } from "./db";
import { currentAccount } from "./access";
import { financeAccess } from "./finance-access";

type CashAccount = {
  id: string; name: string; initial: string; receipts: string; payments: string;
  reversals: string; transfer_in: string; transfer_out: string; final: string;
};
type Snapshot = {
  club: string; basis: string; start: string; end: string; accounts: CashAccount[];
  totals: Omit<CashAccount,"id" | "name">; readers: string[];
};
type Statement = {
  id: string; starts_on: string; ends_on: string; version: number; created_by: string;
  approved_by: string | null; published_at: Date | null; previous_id: string | null;
  reason: string; checksum: string; source_checksum: string; snapshot: Snapshot; approved_at: Date | null;
};

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const keys = ["initial","receipts","payments","reversals","transfer_in","transfer_out","final"] as const;
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const activeMembership = `EXISTS (SELECT 1 FROM club_person p JOIN club_membership m ON m.person_id = p.id
  WHERE p.account_id = u.id AND m.starts_on <= (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
  AND (m.ends_on IS NULL OR m.ends_on > (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date))`;

function validDay(input: string) {
  if (!/^(?!0000)\d{4}-\d\d-\d\d$/.test(input)) return false;
  const day = new Date(input);
  return Number.isFinite(day.valueOf()) && day.toISOString().slice(0,10) === input;
}

async function cashSnapshot(client: PoolClient, start: string, end: string, readers: string[]) {
  const { rows } = await client.query<CashAccount>(`SELECT a.id,a.name,
    coalesce(sum(e.amount_cents) FILTER (WHERE e.occurred_on < $1::date),0)::text AS initial,
    coalesce(sum(e.amount_cents) FILTER (WHERE e.occurred_on BETWEEN $1::date AND $2::date AND o.kind = 'settle' AND e.amount_cents > 0),0)::text AS receipts,
    coalesce(-sum(e.amount_cents) FILTER (WHERE e.occurred_on BETWEEN $1::date AND $2::date AND o.kind = 'settle' AND e.amount_cents < 0),0)::text AS payments,
    coalesce(sum(e.amount_cents) FILTER (WHERE e.occurred_on BETWEEN $1::date AND $2::date AND o.kind = 'reverse'),0)::text AS reversals,
    coalesce(sum(e.amount_cents) FILTER (WHERE e.occurred_on BETWEEN $1::date AND $2::date AND o.kind = 'transfer' AND e.amount_cents > 0),0)::text AS transfer_in,
    coalesce(-sum(e.amount_cents) FILTER (WHERE e.occurred_on BETWEEN $1::date AND $2::date AND o.kind = 'transfer' AND e.amount_cents < 0),0)::text AS transfer_out,
    coalesce(sum(e.amount_cents),0)::text AS final
    FROM finance_account a LEFT JOIN finance_entry e ON e.account_id = a.id AND e.occurred_on <= $2::date
    LEFT JOIN finance_operation o ON o.id = e.operation_id GROUP BY a.id ORDER BY a.id`,[start,end]);
  const totals = Object.fromEntries(keys.map((key)=>[key,rows.reduce((sum,row)=>sum+BigInt(row[key]),0n).toString()])) as Snapshot["totals"];
  const data: Snapshot = { club:"Bar do Juninho FC",basis:"Caixa",start,end,accounts:rows,totals,readers };
  const { rows: sources } = await client.query(`SELECT id,operation_id,account_id,amount_cents::text,occurred_on::text
    FROM finance_entry WHERE occurred_on <= $1::date ORDER BY id`,[end]);
  return { data, checksum:hash(data), source:hash(sources) };
}

export async function statementAdmin(headers: Headers) {
  const actor = await financeAccess(headers);
  if (!actor?.verified || !actor.enrolled) return null;
  const [statements,readers] = await Promise.all([
    database().query<Omit<Statement,"snapshot">>(`SELECT id,starts_on::text,ends_on::text,version,created_by,
      approved_by,approved_at,published_at,previous_id,reason,checksum,source_checksum
      FROM finance_statement ORDER BY created_at DESC,id`),
    database().query<{id:string;name:string}>(`SELECT u.id,u.name FROM "user" u
      WHERE u.club_status = 'active' AND ${activeMembership} ORDER BY u.name,u.id`),
  ]);
  return { actor,statements:statements.rows,readers:readers.rows };
}

export async function readStatement(headers: Headers, id: string) {
  if (!uuid.test(id)) return null;
  const account = await currentAccount(headers);
  if (!account) return null;
  const finance = await financeAccess(headers);
  const internal = Boolean(finance?.verified && finance.enrolled);
  const { rows:[statement] } = await database().query<Statement>(`SELECT s.*,s.starts_on::text,s.ends_on::text
    FROM finance_statement s WHERE s.id = $1 AND ($2::boolean OR (
      s.published_at IS NOT NULL AND EXISTS (
        SELECT 1 FROM finance_statement_reader r JOIN "user" u ON u.id = r.user_id
        WHERE r.statement_id = s.id AND r.user_id = $3 AND s.snapshot->'readers' ? u.id
          AND u.club_status = 'active' AND ${activeMembership}
      )))`,[id,internal,account.id]);
  if (!statement) return null;
  if (internal) return { ...statement,internal };
  // O DTO de leitura elimina nomes de contas, destinatários e observações internas.
  return { ...statement,internal,reason:"",created_by:"",approved_by:null,
    snapshot:{ ...statement.snapshot,readers:[],accounts:statement.snapshot.accounts.map((item,index)=>({
      ...item,id:"",name:`Conta ${index+1}`,
    })) } };
}

export async function publishedStatements(headers: Headers) {
  const account = await currentAccount(headers);
  if (!account) return null;
  const { rows } = await database().query<{id:string;start:string;end:string;version:number}>(`SELECT s.id,
    s.starts_on::text AS start,s.ends_on::text AS end,s.version
    FROM finance_statement s JOIN finance_statement_reader r ON r.statement_id = s.id
    JOIN "user" u ON u.id = r.user_id WHERE u.id = $1 AND u.club_status = 'active'
      AND s.published_at IS NOT NULL AND s.snapshot->'readers' ? u.id AND ${activeMembership}
    ORDER BY s.published_at DESC,s.version DESC`,[account.id]);
  return rows;
}

export async function saveStatement(headers: Headers, data: FormData) {
  const actor = await financeAccess(headers);
  if (!actor?.verified || !actor.enrolled) return "forbidden";
  if (!(data instanceof FormData)) return "invalid";
  const field = (key:string)=> typeof data.get(key) === "string" ? String(data.get(key)).trim() : "";
  const id = field("id");
  const operation = field("operation");
  if (!uuid.test(id) || !["create","approve","publish"].includes(operation)) return "invalid";
  const permission = operation === "create" ? "treasury" : "approver";
  if (!actor.permissions.includes(permission)) return "forbidden";
  return transaction(async (client)=>{
    await client.query("SELECT pg_advisory_xact_lock(19230601)");
    if (!(await client.query(`SELECT 1 FROM finance_permission p JOIN "user" u ON u.id = p.user_id
      WHERE u.id = $1 AND p.permission = $2 AND u.club_status = 'active' FOR SHARE OF p,u`,
      [actor.id,permission])).rowCount) return "forbidden";
    const { rows:[current] } = await client.query<Statement>(`SELECT s.*,s.starts_on::text,s.ends_on::text
      FROM finance_statement s WHERE id = $1 FOR UPDATE`,[id]);
    if (operation === "create") {
      const start = field("start");
      const end = field("end");
      const reason = field("reason");
      const readers = [...new Set(data.getAll("reader").filter((value):value is string=>typeof value === "string"))].sort();
      if (current || !validDay(start) || !validDay(end) || end < start || !reason || reason.length > 500 ||
          readers.length === 0 || readers.length > 1000 || readers.some((reader)=>!reader || reader.length > 200)) return "invalid";
      const eligible = await client.query(`SELECT u.id FROM "user" u WHERE u.id = ANY($1::text[])
        AND u.club_status = 'active' AND ${activeMembership}`,[readers]);
      if (eligible.rowCount !== readers.length) return "invalid";
      const { rows:[previous] } = await client.query<{id:string;version:number}>(`SELECT id,version FROM finance_statement
        WHERE starts_on = $1 AND ends_on = $2 ORDER BY version DESC LIMIT 1`,[start,end]);
      const report = await cashSnapshot(client,start,end,readers);
      await client.query(`INSERT INTO finance_statement
        (id,starts_on,ends_on,version,created_by,previous_id,reason,snapshot,checksum,source_checksum)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [id,start,end,(previous?.version ?? 0)+1,actor.id,previous?.id ?? null,reason,JSON.stringify(report.data),report.checksum,report.source]);
      for (const reader of readers) {
        await client.query("INSERT INTO finance_statement_reader (statement_id,user_id) VALUES ($1,$2)",[id,reader]);
      }
    } else {
      if (!current || current.created_by === actor.id || current.published_at) return "invalid";
      const latest = await client.query("SELECT 1 FROM finance_statement WHERE starts_on = $1 AND ends_on = $2 AND version > $3",
        [current.starts_on,current.ends_on,current.version]);
      if (latest.rowCount) return "invalid";
      const fresh = await cashSnapshot(client,current.starts_on,current.ends_on,current.snapshot.readers);
      if (fresh.source !== current.source_checksum || fresh.checksum !== current.checksum) return "stale";
      if (operation === "approve") {
        if (current.approved_by) return "invalid";
        await client.query("UPDATE finance_statement SET approved_by = $1,approved_at = now() WHERE id = $2",[actor.id,id]);
      } else {
        if (!current.approved_by) return "invalid";
        await client.query("UPDATE finance_statement SET published_at = now() WHERE id = $1",[id]);
      }
    }
    await client.query("INSERT INTO finance_statement_audit (id,statement_id,actor_id,operation) VALUES (gen_random_uuid(),$1,$2,$3)",
      [id,actor.id,operation]);
    return "saved";
  });
}
