import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after,test } from "node:test";
import { POST } from "../src/app/api/auth/[...all]/route";
import { database } from "../src/lib/db";
import { issueInvitation,redeemInvitation } from "../src/lib/invitations";
import { financeDashboard,saveFinance } from "../src/lib/finance";
import { monthlyDashboard,saveMonthlyFinance } from "../src/lib/monthly-finance";

const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
assert.ok(url?.pathname === "/bar_juninho_monthly_test" &&
  ["127.0.0.1","localhost"].includes(url.hostname), "Use o PostgreSQL isolado bar_juninho_monthly_test em loopback.");
const origin = "http://127.0.0.1:3229";
process.env.BETTER_AUTH_URL = origin;
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
after(async()=>database().end());

function form(fields: Record<string,string>) {
  const data = new FormData();
  for (const [key,value] of Object.entries(fields)) data.set(key,value);
  return data;
}

test("mensalidade versionada e conferência histórica com divergências",async()=>{
  const db = database();
  for (const file of ["0001-identidade.sql","0002-cadastros.sql","0005-financeiro.sql","0006-mensalidades.sql"]) {
    await db.query(await readFile("db/migrations/"+file,"utf8"));
  }
  const email = "fake-monthly@example.test";
  const password = randomBytes(20).toString("hex");
  const invite = await issueInvitation(email,null);
  assert.ok(invite);
  assert.ok(await redeemInvitation(invite,"FAKE Mensalidade",password));
  const login = await POST(new Request(origin+"/api/auth/sign-in/email",{
    method:"POST",headers:{origin,"Content-Type":"application/json","x-forwarded-for":"192.0.2.42"},
    body:JSON.stringify({ email,password }),
  }),{ params:Promise.resolve({all:["sign-in","email"]}) });
  assert.equal(login.status,200);
  const actor = new Headers({cookie:login.headers.getSetCookie().map((c)=>c.split(";")[0]).join("; ")});
  const { rows:[user] } = await db.query<{ id:string }>('SELECT id FROM "user" WHERE email = $1',[email]);
  const op = (operation:string,fields:Record<string,string> = {})=>({id:randomUUID(),operation,...fields});
  const save = (fields:Record<string,string>)=>saveMonthlyFinance(actor,form(fields));
  assert.equal(await monthlyDashboard(new Headers()),null);
  assert.equal(await save(op("generate")),"forbidden");
  await db.query("INSERT INTO finance_permission (user_id,permission) VALUES ($1,'approver')",[user.id]);
  // Sessão verificada como fixture. O teste de identidade exercita o MFA real.
  await db.query('UPDATE "user" SET "twoFactorEnabled" = true WHERE id = $1',[user.id]);
  await db.query('UPDATE session SET "mfaVerified" = true WHERE "userId" = $1',[user.id]);
  assert.equal(await save(op("generate")),"forbidden");
  await db.query("INSERT INTO finance_permission (user_id,permission) VALUES ($1,'treasury')",[user.id]);
  const { rows:[type] } = await db.query<{id:string}>("INSERT INTO club_membership_type (label) VALUES ('FAKE Categoria') RETURNING id");
  const { rows:people } = await db.query<{id:string}>("INSERT INTO club_person (name) VALUES ('FAKE Inteiro'),('FAKE Parcial') RETURNING id");
  await db.query(`INSERT INTO club_membership (person_id,type_id,starts_on)
    VALUES ($1,$3,'2024-01-01'),($2,$3,'2024-02-15')`,[people[0].id,people[1].id,type.id]);
  const category = randomUUID();
  const account = randomUUID();
  await db.query("INSERT INTO finance_category (id,name,kind) VALUES ($1,'FAKE Receita','receivable')",[category]);
  await db.query("INSERT INTO finance_account (id,name,kind) VALUES ($1,'FAKE Caixa','cash')",[account]);
  const rule = op("rule",{membership:type.id,category,amount:"17,13",month:"2024-02",due_day:"12",partial:"skip"});
  assert.equal(await save(rule),"saved");
  assert.equal(await save(rule),"saved");
  assert.equal(await save(op("rule",{...rule,id:randomUUID()})),"invalid");
  const generation = op("generate",{membership:type.id,month:"2024-02"});
  assert.deepEqual(await Promise.all([save(generation),save({...generation,id:randomUUID()})]),["saved","saved"]);
  let view = await financeDashboard(actor);
  assert.equal(view?.titles.length,1);
  assert.equal(view?.titles[0].amount_cents,"1713");
  assert.equal(view?.titles[0].due_on,"2024-02-12");
  assert.equal(view?.titles[0].overdue,true);
  assert.equal(view?.accounts[0].balance,"0");
  assert.equal(await save(op("rule",{membership:type.id,category,amount:"20,01",month:"2024-03",due_day:"20",partial:"full"})),"saved");
  assert.equal(await save(op("rule",{membership:type.id,category,amount:"99",month:"2024-01",due_day:"20",partial:"full"})),"invalid");
  assert.equal(await save(op("generate",{membership:type.id,month:"2024-03"})),"saved");
  assert.equal(await save({...generation,id:randomUUID()}),"saved");
  view = await financeDashboard(actor);
  assert.equal(view?.titles.length,3);
  assert.deepEqual(view?.titles.map(t=>t.amount_cents).sort(),["1713","2001","2001"]);
  const charge = view!.titles.find(t=>t.amount_cents==="1713")!;
  const settle = op("settle",{title:charge.id,account,amount:"5,00",date:"2024-02-20",method:"FAKE Manual"});
  assert.equal(await saveFinance(actor,form(settle)),"saved");
  const conference = op("reconcile",{account,date:"2024-02-29",observed:"4,99",reason:"FAKE Conferência"});
  assert.equal(await save(conference),"saved");
  assert.equal(await save(conference),"saved");
  let dashboard = await monthlyDashboard(actor);
  assert.equal(dashboard?.conferences.length,1);
  assert.deepEqual(dashboard?.conferences.map(r=>[r.expected,r.observed,r.difference,r.changed]),[["500","499","-1",false]]);
  assert.equal(await saveFinance(actor,form(op("settle",{...settle,id:randomUUID(),amount:"1,00"}))),"saved");
  dashboard = await monthlyDashboard(actor);
  assert.equal(dashboard?.conferences[0].changed,true);
  assert.equal(dashboard?.conferences[0].expected,"500");
  assert.equal((await financeDashboard(actor))?.accounts[0].balance,"600");
  assert.equal(await save(op("reconcile",{account,date:"2024-02-29",observed:"0,00",reason:"FAKE Zero"})),"saved");
  assert.equal(await save(op("reconcile",{account,date:"2024-02-30",observed:"0",reason:"FAKE Inválida"})),"invalid");
  await assert.rejects(db.query("UPDATE finance_fee_rule SET amount_cents = 1"),/imutável/);
  await assert.rejects(db.query("DELETE FROM finance_reconciliation"),/imutável/);
});
