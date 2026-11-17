import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { POST } from "../src/app/api/auth/[...all]/route";
import { database } from "../src/lib/db";
import { issueInvitation, redeemInvitation } from "../src/lib/invitations";
import { brl, cents, financeDashboard, saveFinance } from "../src/lib/finance";

const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
assert.ok(url?.pathname === "/bar_juninho_finance_test" &&
  ["127.0.0.1","localhost"].includes(url.hostname), "Use o PostgreSQL isolado bar_juninho_finance_test em loopback.");
const origin = "http://127.0.0.1:3227";
process.env.BETTER_AUTH_URL = origin;
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
after(async () => database().end());

async function account(email: string, actor: string | null, address: string) {
  const password = randomBytes(20).toString("hex");
  const code = await issueInvitation(email,actor);
  assert.ok(code);
  assert.ok(await redeemInvitation(code,"FAKE Financeiro",password));
  const { rows: [user] } = await database().query<{ id: string }>('SELECT id FROM "user" WHERE email = $1',[email]);
  const response = await POST(new Request(origin+"/api/auth/sign-in/email",{
    method:"POST",headers:{ origin,"Content-Type":"application/json","x-forwarded-for":address },
    body:JSON.stringify({ email,password }),
  }),{ params:Promise.resolve({ all:["sign-in","email"] }) });
  assert.equal(response.status,200);
  return { id:user.id,headers:new Headers({ cookie:response.headers.getSetCookie().map((v)=>v.split(";")[0]).join("; ") }) };
}

function form(fields: Record<string,string>) {
  const data = new FormData();
  for (const [key,value] of Object.entries(fields)) data.set(key,value);
  return data;
}

test("centavos exatos, aprovações, retries, concorrência, estorno e transferência",async () => {
  const db = database();
  for (const file of ["0001-identidade.sql","0005-financeiro.sql"]) {
    await db.query(await readFile("db/migrations/"+file,"utf8"));
  }
  const admin = await account("fake-finance-admin@example.test",null,"192.0.2.31");
  const treasury = await account("fake-treasury@example.test",admin.id,"192.0.2.32");
  const approver = await account("fake-approver@example.test",admin.id,"192.0.2.33");
  const member = await account("fake-member-finance@example.test",admin.id,"192.0.2.34");
  const run = (who: typeof admin, input: Record<string,string>) => saveFinance(who.headers,form(input));
  const operation = (kind: string, fields: Record<string,string> = {}) => ({ operation:kind,id:randomUUID(),...fields });
  assert.equal(cents("0,01")! + cents("0,02")!,3n);
  assert.equal(cents("1.234,56"),null);
  assert.equal(cents("-1"),null);
  assert.equal(cents("0"),null);
  assert.equal(brl("12345678901234567"),"R$ 123.456.789.012.345,67");
  for (const who of [admin,treasury,member]) {
    assert.equal(await financeDashboard(who.headers),null);
    assert.equal(await run(who,operation("account",{ name:"FAKE Caixa",type:"cash" })),"forbidden");
  }
  await db.query("INSERT INTO finance_permission (user_id,permission) VALUES ($1,'treasury'),($1,'approver'),($2,'approver')",
    [treasury.id,approver.id]);
  assert.equal(await financeDashboard(treasury.headers),null);
  for (const who of [treasury,approver]) {
    // O teste de identidade exercita o MFA real. Aqui a sessão verificada é fixture.
    await db.query('UPDATE "user" SET "twoFactorEnabled" = true WHERE id = $1',[who.id]);
    await db.query('UPDATE session SET "mfaVerified" = true WHERE "userId" = $1',[who.id]);
  }
  const cash = operation("account",{ name:"FAKE Caixa",type:"cash" });
  const bank = operation("account",{ name:"FAKE Banco",type:"bank" });
  const revenue = operation("category",{ name:"FAKE Receita",type:"receivable" });
  const expense = operation("category",{ name:"FAKE Despesa",type:"payable" });
  for (const op of [cash,bank,revenue,expense]) assert.equal(await run(treasury,op),"saved");
  assert.equal(await run(approver,operation("account",{ name:"FAKE Negado",type:"cash" })),"forbidden");
  const titleFields = { counterparty:"FAKE Pessoa",description:"FAKE Obrigação",amount:"10,03",date:"2026-11-17",due:"2026-12-01" };
  const receivable = operation("title",{ ...titleFields,category:revenue.id });
  const payable = operation("title",{ ...titleFields,category:expense.id });
  assert.equal(await run(treasury,receivable),"saved");
  assert.equal(await run(treasury,payable),"saved");
  const settlement = { title:payable.id,account:cash.id,amount:"1,00",date:"2026-11-17",method:"FAKE Manual" };
  assert.equal(await run(treasury,operation("settle",settlement)),"invalid");
  assert.equal(await run(treasury,operation("approve",{ title:payable.id })),"invalid");
  assert.equal(await run(approver,operation("approve",{ title:payable.id })),"saved");
  const partial = operation("settle",{ ...settlement,title:receivable.id,amount:"0,03" });
  assert.deepEqual(await Promise.all([run(treasury,partial),run(treasury,partial)]),["saved","saved"]);
  assert.equal(await run(treasury,{ ...partial,amount:"0,04" }),"invalid");
  const concurrent = { ...settlement,title:receivable.id,amount:"6,00" };
  assert.deepEqual((await Promise.all([run(treasury,operation("settle",concurrent)),run(treasury,operation("settle",concurrent))])).sort(),["invalid","saved"]);
  const reversal = operation("reverse",{ settlement:partial.id,date:"2026-11-18",reason:"FAKE Correção" });
  assert.equal(await run(treasury,reversal),"saved");
  assert.equal(await run(treasury,reversal),"saved");
  assert.equal(await run(treasury,operation("reverse",{ settlement:partial.id,date:"2026-11-18",reason:"FAKE Repetido" })),"invalid");
  let dashboard = await financeDashboard(treasury.headers);
  assert.equal(dashboard?.titles.find(t=>t.id===receivable.id)?.balance,"403");
  assert.equal(dashboard?.accounts.find(a=>a.id===cash.id)?.balance,"600");
  assert.equal(await run(treasury,operation("settle",settlement)),"saved");
  const transfer = operation("transfer",{ account:cash.id,destination:bank.id,amount:"2,00",date:"2026-11-18" });
  assert.equal(await run(treasury,transfer),"saved");
  dashboard = await financeDashboard(treasury.headers);
  assert.equal(dashboard?.accounts.find(a=>a.id===cash.id)?.balance,"300");
  assert.equal(dashboard?.accounts.find(a=>a.id===bank.id)?.balance,"200");
  assert.equal(dashboard?.accounts.reduce((total,a)=>total+BigInt(a.balance),0n),500n);
  assert.equal((await db.query("SELECT count(*)::int AS total FROM finance_settlement")).rows[0].total,3);
  await assert.rejects(db.query("UPDATE finance_entry SET amount_cents = 1"),/imutável/);
  await assert.rejects(db.query("DELETE FROM finance_operation WHERE id = $1",[partial.id]),/imutável/);
  await db.query("DELETE FROM finance_permission WHERE user_id = $1",[treasury.id]);
  assert.equal(await run(treasury,operation("account",{ name:"FAKE Revogado",type:"cash" })),"forbidden");
  assert.equal(await financeDashboard(member.headers),null);
});
