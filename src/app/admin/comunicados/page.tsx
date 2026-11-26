import { adminNavigationDenied, adminPageHeaders } from "../admin-navigation";
import { AdminFrame } from "../admin-frame";
import { randomUUID } from "node:crypto";
import { communicationAdmin } from "../../../lib/communication";
import { templateVariables } from "../../../lib/communication-text";
import { communicationForm,openWhatsAppForm } from "./actions";

function Operation({kind}:{kind:string}) {
  return <><input type="hidden" name="id" value={randomUUID()} /><input type="hidden" name="operation" value={kind} /></>;
}

export default async function CommunicationPage({searchParams}:{searchParams:Promise<{salvo?:string;erro?:string}>}) {
  const requestHeaders = await adminPageHeaders();
  const view = await communicationAdmin(requestHeaders);
  if (!view) return adminNavigationDenied(requestHeaders, "comunicados");
  const {salvo,erro} = await searchParams;
  return (
    <AdminFrame section="comunicados" title="Comunicação do clube">
      {salvo === "1" && <p role="status">Registro concluído.</p>}
      {erro === "1" && <p role="alert">Confira os campos, destinatários, variáveis e consentimentos.</p>}
      <details><summary>Criar modelo</summary>
        <form className="identity-form" action={communicationForm}>
          <Operation kind="template" />
          <label>Nome do modelo<input name="name" maxLength={100} required /></label>
          <label>Texto<textarea name="body" maxLength={2000} rows={5} required /></label>
          <p>Variáveis entre chaves disponíveis — {templateVariables}.</p>
          <button className="action">Registrar modelo</button>
        </form>
      </details>
      <h2>Preparar comunicado interno</h2>
      <form className="identity-form" action={communicationForm}>
        <Operation kind="notice" />
        <label>Título<input name="title" maxLength={150} required /></label>
        <label>Modelo<select name="template" defaultValue="">
          <option value="">Texto livre</option>{view.templates.map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label>Texto livre<textarea name="body" maxLength={2000} rows={5} /></label>
        <details><summary>Valores das variáveis do modelo</summary>
          <p>Os valores preenchidos compõem o mesmo texto para todos os destinatários selecionados.</p>
          {["nome","data","local","adversario","vencimento","valor","periodo"].map((name)=><label key={name}>
            {name}<input name={name} maxLength={200} />
          </label>)}
        </details>
        <fieldset>
          <legend>Destinatários</legend>
          {view.users.map((user)=><label key={user.id}><input name="recipient" type="checkbox" value={user.id} />
            {" "}{user.name} ({user.id.slice(0,8)})
          </label>)}
        </fieldset>
        <button className="action">Disponibilizar comunicado</button>
      </form>
      <h2>Comunicados registrados</h2>
      {view.notices.length === 0 && <p>Nenhum comunicado registrado.</p>}
      {view.notices.map((notice)=><details key={notice.id}>
        <summary>{notice.title}</summary>
        <p className="notice-body">{notice.body}</p>
        <h3>Preparação manual para WhatsApp</h3>
        <ul>{view.recipients.filter((item)=>item.notice_id === notice.id).map((recipient)=>{
          const allowed = view.users.find((user)=>user.id === recipient.user_id)?.allowed;
          return <li key={recipient.user_id}>
            {recipient.name} · {allowed ? "Autorizou WhatsApp" : "WhatsApp sem autorização"}
            {allowed && (
              <form className="identity-form" action={communicationForm}>
                <Operation kind="prepared" />
                <input type="hidden" name="notice" value={notice.id} />
                <input type="hidden" name="recipient" value={recipient.user_id} />
                <button className="action">Preparar mensagem</button>
              </form>
            )}
          </li>;
        })}</ul>
        {view.attempts.filter((item)=>item.notice_id === notice.id).map((attempt)=><div key={attempt.id}>
          <p>{attempt.name} · {attempt.opened ? "Abertura solicitada" : "Mensagem preparada"}</p>
          <form className="identity-form" action={openWhatsAppForm}>
            <input type="hidden" name="id" value={attempt.id} />
            <p>Confira o comunicado acima. Você confirmará o envio no WhatsApp.</p>
            <button className="action">Abrir WhatsApp manualmente</button>
          </form>
        </div>)}
      </details>)}
      <h2>Modelos registrados</h2>
      <ul className="match-list">{view.templates.map((item)=><li key={item.id}>
        <h3>{item.name}</h3><p className="notice-body">{item.body}</p>
      </li>)}</ul>
    </AdminFrame>
  );
}
