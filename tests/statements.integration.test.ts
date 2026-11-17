import assert from "node:assert/strict";
import { randomBytes,randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after,test } from "node:test";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { POST } from "../src/app/api/auth/[...all]/route";
import { database } from "../src/lib/db";
import { issueInvitation,redeemInvitation } from "../src/lib/invitations";
import { saveFinance } from "../src/lib/finance";
import { publishedStatements,readStatement,saveStatement } from "../src/lib/statements";

const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
assert.ok(url?.pathname === "/bar_juninho_statements_test" && ["localhost","127.0.0.1"].includes(url.hostname),
  "Use PostgreSQL isolado bar_juninho_statements_test em loopback.");
const origin = "http://127.0.0.1:3230";
process.env.BETTER_AUTH_URL = origin;
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
after(async()=>database().end());

async function account(email:string,actor:string|null,address:string) {
  const password = randomBytes(20).toString("hex");
  const invite = await issueInvitation(email,actor);
  assert.ok(invite);
  assert.ok(await redeemInvitation(invite,"FAKE Prestação",password));
  const { rows:[user] } = await database().query<{id:string}>('SELECT id FROM "user" WHERE email = $1',[email]);
  const login = await POST(new Request(origin+"/api/auth/sign-in/email",{
    method:"POST",headers:{origin,"Content-Type":"application/json","x-forwarded-for":address},body:JSON.stringify({email,password}),
  }),{params:Promise.resolve({all:["sign-in","email"]})});
  assert.equal(login.status,200);
  return { id:user.id,headers:new Headers({cookie:login.headers.getSetCookie().map((c)=>c.split(";")[0]).join("; ")}) };
}

function form(fields:Record<string,string>,readers:string[] = []) {
  const data = new FormData();
  for (const [key,value] of Object.entries(fields)) data.set(key,value);
  for (const reader of readers) data.append("reader",reader);
  return data;
}

test("snapshot, aprovação distinta, destinatários e retificação",async()=>{
  const db = database();
  for (const migration of ["0001-identidade.sql","0002-cadastros.sql","0005-financeiro.sql","0007-prestacoes.sql"]) {
    await db.query(await readFile("db/migrations/"+migration,"utf8"));
  }
  const treasury = await account("fake-statement-treasury@example.test",null,"192.0.2.51");
  const approver = await account("fake-statement-approver@example.test",treasury.id,"192.0.2.52");
  const member = await account("fake-statement-member@example.test",treasury.id,"192.0.2.53");
  const outsider = await account("fake-statement-outsider@example.test",treasury.id,"192.0.2.54");
  await db.query("INSERT INTO finance_permission (user_id,permission) VALUES ($1,'treasury'),($1,'approver'),($2,'approver')",[treasury.id,approver.id]);
  for (const actor of [treasury,approver]) {
    // A suíte de identidade verifica o MFA real.
    await db.query('UPDATE "user" SET "twoFactorEnabled" = true WHERE id = $1',[actor.id]);
    await db.query('UPDATE session SET "mfaVerified" = true WHERE "userId" = $1',[actor.id]);
  }
  await db.query(`WITH p AS (INSERT INTO club_person (name,account_id) VALUES ('FAKE Leitor',$1) RETURNING id),
    t AS (INSERT INTO club_membership_type (label) VALUES ('FAKE Associado') RETURNING id)
    INSERT INTO club_membership (person_id,type_id,starts_on) SELECT p.id,t.id,current_date-1 FROM p CROSS JOIN t`,[member.id]);
  const accountId = randomUUID();
  const categoryId = randomUUID();
  const titleId = randomUUID();
  const manual = (operation:string,fields:Record<string,string> = {})=>({operation,id:randomUUID(),...fields});
  for (const data of [
    manual("account",{id:accountId,name:"FAKE Conta privada",type:"bank"}),
    manual("category",{id:categoryId,name:"FAKE Receita",type:"receivable"}),
    manual("title",{id:titleId,category:categoryId,counterparty:"FAKE Dado privado",description:"FAKE Descrição privada",amount:"50",date:"2024-02-01",due:"2024-02-29"}),
    manual("settle",{title:titleId,account:accountId,amount:"20",date:"2024-02-29",method:"FAKE Manual"}),
  ]) assert.equal(await saveFinance(treasury.headers,form(data)),"saved");

  const id = randomUUID();
  const report = {operation:"create",id,start:"2024-02-01",end:"2024-02-29",reason:"FAKE Observação restrita"};
  assert.equal(await saveStatement(member.headers,form(report,[member.id])),"forbidden");
  assert.equal(await saveStatement(treasury.headers,form(report,[outsider.id])),"invalid");
  assert.equal(await saveStatement(treasury.headers,form(report,[member.id])),"saved");
  assert.equal(await readStatement(member.headers,id),null);
  assert.equal(await saveStatement(approver.headers,form({id,operation:"publish"})),"invalid");
  assert.equal(await saveStatement(treasury.headers,form({id,operation:"approve"})),"invalid");
  assert.equal(await saveStatement(approver.headers,form({id,operation:"approve"})),"saved");
  assert.equal(await saveStatement(approver.headers,form({id,operation:"publish"})),"saved");
  const published = await readStatement(member.headers,id);
  assert.ok(published);
  assert.equal(published.snapshot.totals.final,"2000");
  assert.equal(published.snapshot.accounts[0].name,"Conta 1");
  for (const forbidden of ["FAKE Conta privada","FAKE Dado privado","FAKE Observação restrita",treasury.id]) {
    assert.ok(!JSON.stringify(published).includes(forbidden));
  }
  if (process.env.STATEMENT_HTTP_TEST === "1") {
    const server = spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","3230"],{
      env:{...process.env,NEXT_TELEMETRY_DISABLED:"1"},windowsHide:true,stdio:"ignore",
    });
    try {
      let ready = false;
      for (let attempt=0;attempt<40;attempt++) {
        try {
          ready = (await fetch(origin+"/entrar")).ok;
          if (ready) break;
        } catch {}
        await wait(200);
      }
      assert.ok(ready,"Servidor local precisa iniciar para a verificação HTTP.");
      assert.equal((await fetch(origin+"/prestacoes/"+id)).status,404);
      assert.equal((await fetch(origin+"/prestacoes/"+id,{headers:outsider.headers})).status,404);
      const response = await fetch(origin+"/prestacoes/"+id,{headers:member.headers});
      assert.equal(response.status,200);
      const html = await response.text();
      assert.ok(html.includes("Imprimir ou salvar em PDF"));
      assert.ok(!html.includes("FAKE Conta privada"));
      assert.ok(!html.includes("FAKE Observação restrita"));
    } finally {
      server.kill();
    }
  }
  assert.equal(await readStatement(outsider.headers,id),null);
  assert.equal(await readStatement(new Headers(),id),null);
  assert.equal((await publishedStatements(member.headers))?.length,1);
  await assert.rejects(db.query("UPDATE finance_statement SET reason = 'FAKE alteração' WHERE id = $1",[id]),/preservada/);

  const staleId = randomUUID();
  assert.equal(await saveStatement(treasury.headers,form({...report,id:staleId,reason:"FAKE Retificação"},[member.id])),"saved");
  assert.equal(await saveFinance(treasury.headers,form(manual("settle",{
    title:titleId,account:accountId,amount:"5",date:"2024-02-20",method:"FAKE Manual",
  }))),"saved");
  assert.equal(await saveStatement(approver.headers,form({id:staleId,operation:"approve"})),"stale");
  assert.equal((await readStatement(member.headers,id))?.checksum,published.checksum);
  assert.equal((await readStatement(member.headers,id))?.snapshot.totals.final,"2000");
  const correctedId = randomUUID();
  assert.equal(await saveStatement(treasury.headers,form({...report,id:correctedId,reason:"FAKE Nova revisão"},[member.id])),"saved");
  assert.equal(await saveStatement(approver.headers,form({id:correctedId,operation:"approve"})),"saved");
  assert.equal(await saveStatement(approver.headers,form({id:correctedId,operation:"publish"})),"saved");
  assert.equal((await readStatement(member.headers,correctedId))?.snapshot.totals.final,"2500");
  assert.equal((await publishedStatements(member.headers))?.length,2);
  await db.query("UPDATE club_membership SET ends_on = current_date WHERE person_id = (SELECT id FROM club_person WHERE account_id = $1)",[member.id]);
  assert.equal(await readStatement(member.headers,id),null);
  assert.equal((await publishedStatements(member.headers))?.length,0);
});
