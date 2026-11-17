import assert from "node:assert/strict";
import { randomBytes,randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after,test } from "node:test";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { POST } from "../src/app/api/auth/[...all]/route";
import { database } from "../src/lib/db";
import { issueInvitation,redeemInvitation } from "../src/lib/invitations";
import { communicationAdmin,communicationInbox,openWhatsApp,saveCommunication,saveCommunicationPreference } from "../src/lib/communication";
import { renderMessage,whatsappLink } from "../src/lib/communication-text";

const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
assert.ok(url?.pathname === "/bar_juninho_communication_test" &&
  ["127.0.0.1","localhost"].includes(url.hostname),"Use PostgreSQL isolado bar_juninho_communication_test em loopback.");
const origin = "http://127.0.0.1:3231";
process.env.BETTER_AUTH_URL = origin;
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
after(async()=>database().end());

function form(fields:Record<string,string>,recipients:string[] = []) {
  const result = new FormData();
  for (const [key,value] of Object.entries(fields)) result.set(key,value);
  for (const recipient of recipients) result.append("recipient",recipient);
  return result;
}

async function account(email:string,actor:string|null,address:string) {
  const password = randomBytes(20).toString("hex");
  const token = await issueInvitation(email,actor);
  assert.ok(token);
  assert.ok(await redeemInvitation(token,"FAKE Comunicação",password));
  const {rows:[user]} = await database().query<{id:string}>('SELECT id FROM "user" WHERE email = $1',[email]);
  const login = await POST(new Request(origin+"/api/auth/sign-in/email",{
    method:"POST",headers:{origin,"Content-Type":"application/json","x-forwarded-for":address},body:JSON.stringify({email,password}),
  }),{params:Promise.resolve({all:["sign-in","email"]})});
  assert.equal(login.status,200);
  return {id:user.id,headers:new Headers({cookie:login.headers.getSetCookie().map((c)=>c.split(";")[0]).join("; ")})};
}

test("comunicados privados, consentimento e WhatsApp somente preparado ou aberto",async()=>{
  const db = database();
  for (const migration of ["0001-identidade.sql","0008-comunicacao.sql"]) {
    await db.query(await readFile("db/migrations/"+migration,"utf8"));
  }
  assert.equal(renderMessage("Olá {nome}, jogo em {data}",{nome:"FAKE",data:"20/11"}),"Olá FAKE, jogo em 20/11");
  assert.equal(renderMessage("Valor {valor}",{}),null);
  assert.equal(renderMessage("Olá {senha}",{senha:"FAKE"}),null);
  assert.equal(whatsappLink("numero","FAKE"),null);
  assert.equal(whatsappLink("+5511999999999","FAKE"),null);
  const phone = "12025550123"; // Número fictício reservado ao teste. Nenhuma chamada externa é feita.
  const encoded = whatsappLink(phone,"FAKE & ação\nmensagem?");
  assert.ok(encoded);
  assert.equal(new URL(encoded).searchParams.get("text"),"FAKE & ação\nmensagem?");
  const admin = await account("fake-communication-admin@example.test",null,"192.0.2.61");
  const member = await account("fake-communication-member@example.test",admin.id,"192.0.2.62");
  const other = await account("fake-communication-other@example.test",admin.id,"192.0.2.63");
  const id = randomUUID();
  const notice = {id,operation:"notice",title:"FAKE Convocação",body:"FAKE Aviso & revisão"};
  assert.equal(await communicationInbox(new Headers()),null);
  for (const headers of [new Headers(),admin.headers,member.headers]) {
    assert.equal(await communicationAdmin(headers),null);
    assert.equal(await saveCommunication(headers,form(notice,[member.id])),"forbidden");
  }
  // Sessão verificada como fixture. O teste de identidade verifica o MFA real.
  await db.query('UPDATE "user" SET "twoFactorEnabled" = true WHERE id = $1',[admin.id]);
  await db.query('UPDATE session SET "mfaVerified" = true WHERE "userId" = $1',[admin.id]);
  assert.equal(await saveCommunication(admin.headers,form(notice,[member.id])),"saved");
  assert.equal(await saveCommunication(admin.headers,form(notice,[member.id])),"invalid");
  assert.equal((await communicationInbox(member.headers))?.notices.length,1);
  assert.equal((await communicationInbox(other.headers))?.notices.length,0);
  const template = randomUUID();
  assert.equal(await saveCommunication(admin.headers,form({id:template,operation:"template",name:"FAKE Modelo",body:"Olá {nome}, jogo em {data}"})),"saved");
  assert.equal(await saveCommunication(admin.headers,form({
    id:randomUUID(),operation:"notice",title:"FAKE Modelo incompleto",template,nome:"FAKE",
  },[member.id])),"invalid");
  assert.equal(await saveCommunication(admin.headers,form({
    id:randomUUID(),operation:"notice",title:"FAKE Modelo completo",template,nome:"FAKE",data:"20/11",
  },[member.id])),"saved");
  const attempt = randomUUID();
  const prepare = {id:attempt,operation:"prepared",notice:id,recipient:member.id};
  assert.equal(await saveCommunication(admin.headers,form(prepare)),"invalid");
  assert.equal(await saveCommunicationPreference(member.headers,form({allowed:"yes",phone:"Inválido"})),"invalid");
  assert.equal(await saveCommunicationPreference(member.headers,form({allowed:"yes",phone})),"saved");
  assert.equal(await saveCommunication(admin.headers,form(prepare)),"saved");
  assert.equal(await openWhatsApp(member.headers,attempt),null);
  const link = await openWhatsApp(admin.headers,attempt);
  assert.equal(link,whatsappLink(phone,notice.title+"\n\n"+notice.body));
  assert.equal((await communicationAdmin(admin.headers))?.attempts[0].opened,true);
  assert.ok(!JSON.stringify(await communicationAdmin(admin.headers)).includes(phone));
  assert.equal(await saveCommunicationPreference(member.headers,form({allowed:"no",phone})),"saved");
  assert.equal((await communicationInbox(member.headers))?.preference.phone,null);
  assert.equal(await openWhatsApp(admin.headers,attempt),null);
  assert.equal(await saveCommunication(admin.headers,form({...prepare,id:randomUUID()})),"invalid");
  const {rows:states} = await db.query<{operation:string}>("SELECT DISTINCT operation FROM communication_audit");
  assert.ok(!states.some((row)=>row.operation === "sent"));
  assert.equal(await saveCommunicationPreference(other.headers,form({allowed:"yes",phone})),"saved");
  const wrongRecipient = randomUUID();
  assert.equal(await saveCommunication(admin.headers,form({
    ...prepare,id:wrongRecipient,recipient:other.id,
  })),"invalid");
  if (process.env.COMMUNICATION_HTTP_TEST === "1") {
    const server = spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","3231"],{
      env:{...process.env,NEXT_TELEMETRY_DISABLED:"1"},windowsHide:true,stdio:"ignore",
    });
    try {
      let ready = false;
      for (let i=0;i<40;i++) {
        try { ready = (await fetch(origin+"/entrar")).ok; if (ready) break; } catch {}
        await wait(200);
      }
      assert.ok(ready);
      const visitor = await fetch(origin+"/comunicados",{redirect:"manual"});
      assert.equal(visitor.status,307);
      assert.equal(visitor.headers.get("location"),"/entrar");
      assert.equal((await fetch(origin+"/admin/comunicados",{headers:member.headers})).status,404);
      const own = await fetch(origin+"/comunicados",{headers:member.headers});
      assert.equal(own.status,200);
      assert.ok((await own.text()).includes(notice.title));
      const hidden = await fetch(origin+"/comunicados",{headers:other.headers});
      assert.equal(hidden.status,200);
      assert.ok(!(await hidden.text()).includes(notice.title));
      assert.equal((await fetch(origin+"/admin/comunicados",{headers:admin.headers})).status,200);
    } finally {
      server.kill();
    }
  }
  await db.query('UPDATE "user" SET club_status = \'suspended\' WHERE id = $1',[other.id]);
  assert.equal(await communicationInbox(other.headers),null);
  await assert.rejects(db.query("UPDATE communication_notice SET body = 'FAKE Alteração' WHERE id = $1",[id]),/preservado/);
});
