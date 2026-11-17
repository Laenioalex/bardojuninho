import "server-only";
import { administrator,currentAccount } from "./access";
import { database,transaction } from "./db";
import { renderMessage,whatsappLink } from "./communication-text";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const field = (data:FormData,key:string)=>typeof data.get(key) === "string" ? String(data.get(key)).trim() : "";

export async function communicationInbox(headers:Headers) {
  const actor = await currentAccount(headers);
  if (!actor) return null;
  const [notices,preferences] = await Promise.all([
    database().query<{id:string;title:string;body:string;created_at:Date}>(`SELECT n.id,n.title,n.body,n.created_at
      FROM communication_notice n JOIN communication_recipient r ON r.notice_id = n.id
      WHERE r.user_id = $1 ORDER BY n.created_at DESC,n.id`,[actor.id]),
    database().query<{whatsapp_allowed:boolean;phone:string|null}>(
      "SELECT whatsapp_allowed,phone FROM communication_preference WHERE user_id = $1",[actor.id]),
  ]);
  return { actor,notices:notices.rows,preference:preferences.rows[0] ?? {whatsapp_allowed:false,phone:null} };
}

export async function saveCommunicationPreference(headers:Headers,data:FormData) {
  const actor = await currentAccount(headers);
  if (!actor) return "forbidden";
  if (!(data instanceof FormData)) return "invalid";
  const allowed = field(data,"allowed") === "yes";
  const phone = field(data,"phone").replace(/[+\s().-]/g,"");
  if (allowed && !/^[1-9]\d{7,14}$/.test(phone)) return "invalid";
  return transaction(async(client)=>{
    const active = await client.query('SELECT 1 FROM "user" WHERE id = $1 AND club_status = \'active\' FOR SHARE',[actor.id]);
    if (!active.rowCount) return "forbidden";
    await client.query(`INSERT INTO communication_preference (user_id,whatsapp_allowed,phone) VALUES ($1,$2,$3)
      ON CONFLICT (user_id) DO UPDATE SET whatsapp_allowed = EXCLUDED.whatsapp_allowed,
      phone = EXCLUDED.phone,updated_at = now()`,[actor.id,allowed,allowed ? phone : null]);
    await client.query(`INSERT INTO communication_audit (actor_id,operation,resource_id,detail)
      VALUES ($1,'consent',$1,$2)`,[actor.id,allowed ? "Avisos do clube por WhatsApp autorizados pelo titular" : "Autorização para WhatsApp revogada pelo titular"]);
    return "saved";
  });
}

export async function communicationAdmin(headers:Headers) {
  if (!await administrator(headers)) return null;
  const [users,templates,notices,attempts] = await Promise.all([
    database().query<{id:string;name:string;allowed:boolean}>(`SELECT u.id,u.name,
      coalesce(p.whatsapp_allowed,false) AS allowed FROM "user" u
      LEFT JOIN communication_preference p ON p.user_id = u.id WHERE u.club_status = 'active' ORDER BY u.name,u.id`),
    database().query<{id:string;name:string;body:string}>("SELECT id,name,body FROM communication_template ORDER BY created_at DESC,id"),
    database().query<{id:string;title:string;body:string;created_at:Date}>("SELECT id,title,body,created_at FROM communication_notice ORDER BY created_at DESC,id"),
    database().query<{id:string;notice_id:string;user_id:string;name:string;opened:boolean}>(`SELECT a.id,a.notice_id,a.user_id,u.name,
      EXISTS (SELECT 1 FROM communication_audit e WHERE e.operation = 'opened' AND e.resource_id = a.id::text) AS opened
      FROM communication_attempt a JOIN "user" u ON u.id = a.user_id ORDER BY a.prepared_at DESC,a.id`),
  ]);
  const {rows:recipients} = await database().query<{notice_id:string;user_id:string;name:string}>(
    `SELECT r.notice_id,r.user_id,u.name FROM communication_recipient r JOIN "user" u ON u.id = r.user_id
      WHERE u.club_status = 'active' ORDER BY u.name,u.id`);
  return {users:users.rows,templates:templates.rows,notices:notices.rows,attempts:attempts.rows,recipients};
}

export async function saveCommunication(headers:Headers,data:FormData) {
  const actor = await administrator(headers);
  if (!actor) return "forbidden";
  if (!(data instanceof FormData)) return "invalid";
  const id = field(data,"id");
  const operation = field(data,"operation");
  if (!uuid.test(id)) return "invalid";
  return transaction(async(client)=>{
    await client.query("SELECT pg_advisory_xact_lock(19230901)");
    if (operation === "template") {
      const name = field(data,"name");
      const body = field(data,"body");
      if (!name || name.length > 100 || !body || body.length > 2000 ||
          !renderMessage(body,{nome:"N",data:"D",local:"L",adversario:"A",vencimento:"V",valor:"R",periodo:"P"})) return "invalid";
      const result = await client.query(`INSERT INTO communication_template (id,created_by,name,body)
        VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,[id,actor.id,name,body]);
      if (!result.rowCount) return "invalid";
    } else if (operation === "notice") {
      const title = field(data,"title");
      let body = field(data,"body");
      const template = field(data,"template");
      if (template) {
        if (!uuid.test(template)) return "invalid";
        const {rows:[source]} = await client.query<{body:string}>("SELECT body FROM communication_template WHERE id = $1",[template]);
        if (!source) return "invalid";
        const rendered = renderMessage(source.body,{
          nome:field(data,"nome"),data:field(data,"data"),local:field(data,"local"),adversario:field(data,"adversario"),
          vencimento:field(data,"vencimento"),valor:field(data,"valor"),periodo:field(data,"periodo"),
        });
        if (!rendered) return "invalid";
        body = rendered;
      }
      const recipients = [...new Set(data.getAll("recipient").filter((value):value is string=>typeof value === "string"))];
      if (!title || title.length > 150 || !body || title.length + body.length + 2 > 2000 || !recipients.length || recipients.length > 1000) return "invalid";
      const active = await client.query('SELECT id FROM "user" WHERE id = ANY($1::text[]) AND club_status = \'active\' FOR SHARE',[recipients]);
      if (active.rowCount !== recipients.length) return "invalid";
      const result = await client.query(`INSERT INTO communication_notice (id,created_by,title,body)
        VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,[id,actor.id,title,body]);
      if (!result.rowCount) return "invalid";
      for (const recipient of recipients) {
        await client.query("INSERT INTO communication_recipient (notice_id,user_id) VALUES ($1,$2)",[id,recipient]);
      }
    } else if (operation === "prepared") {
      const notice = field(data,"notice");
      const recipient = field(data,"recipient");
      if (!uuid.test(notice)) return "invalid";
      const prepared = await client.query(`INSERT INTO communication_attempt (id,notice_id,user_id,prepared_by)
        SELECT $1,r.notice_id,r.user_id,$4 FROM communication_recipient r
        JOIN communication_preference p ON p.user_id = r.user_id
        JOIN "user" u ON u.id = r.user_id
        WHERE r.notice_id = $2 AND r.user_id = $3 AND p.whatsapp_allowed AND u.club_status = 'active'
        ON CONFLICT DO NOTHING`,[id,notice,recipient,actor.id]);
      if (!prepared.rowCount) return "invalid";
    } else return "invalid";
    await client.query("INSERT INTO communication_audit (actor_id,operation,resource_id,detail) VALUES ($1,$2,$3,$4)",
      [actor.id,operation,id,operation === "prepared" ? "Mensagem preparada para abertura manual" : "Registro criado"]);
    return "saved";
  });
}

export async function openWhatsApp(headers:Headers,id:string) {
  const actor = await administrator(headers);
  if (!actor || !uuid.test(id)) return null;
  return transaction(async(client)=>{
    const {rows:[attempt]} = await client.query<{phone:string;title:string;body:string}>(`SELECT p.phone,n.title,n.body
      FROM communication_attempt a JOIN communication_preference p ON p.user_id = a.user_id
      JOIN communication_notice n ON n.id = a.notice_id JOIN "user" u ON u.id = a.user_id
      WHERE a.id = $1 AND p.whatsapp_allowed AND u.club_status = 'active' FOR SHARE OF p,u`,[id]);
    if (!attempt) return null;
    const link = whatsappLink(attempt.phone,attempt.title+"\n\n"+attempt.body);
    if (!link) return null;
    await client.query("INSERT INTO communication_audit (actor_id,operation,resource_id,detail) VALUES ($1,'opened',$2,$3)",
      [actor.id,id,"Abertura manual solicitada; envio depende da confirmação no WhatsApp"]);
    return link;
  });
}
