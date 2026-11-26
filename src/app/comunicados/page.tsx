import { MemberFrame } from "../member-frame";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { communicationInbox } from "../../lib/communication";
import { preferenceForm } from "./actions";

export default async function InboxPage({searchParams}:{searchParams:Promise<{salvo?:string;erro?:string}>}) {
  const inbox = await communicationInbox(await headers());
  if (!inbox) redirect("/entrar");
  const {salvo,erro} = await searchParams;
  return (
    <MemberFrame title="Meus comunicados">
      {salvo === "1" && <p role="status">Preferência atualizada.</p>}
      {erro === "1" && <p role="alert">Confira o número com código do país e DDD.</p>}
      <div className="club-member-grid">
        <details className="panel club-preferences">
            <summary>Preferências de WhatsApp</summary>
            <form className="identity-form" action={preferenceForm}>
              <label>Receber avisos do clube pelo WhatsApp
                <select name="allowed" defaultValue={inbox.preference.whatsapp_allowed ? "yes" : "no"}>
                  <option value="no">Não autorizo</option><option value="yes">Autorizo</option>
                </select>
              </label>
              <label>Meu número com código do país e DDD
                <input name="phone" type="tel" autoComplete="tel" maxLength={30} defaultValue={inbox.preference.phone ?? ""} />
              </label>
              <p>Ao autorizar, você permite que a administração prepare avisos do clube para esse número. Você pode revogar esta preferência aqui.</p>
              <button className="action">Salvar preferência</button>
            </form>
        </details>
        <section className="panel">
          <h2>Avisos para minha conta</h2>
          {inbox.notices.length === 0 && <p>Nenhum comunicado disponível.</p>}
          <ul className="match-list">{inbox.notices.map((notice)=><li key={notice.id}>
            <h3>{notice.title}</h3>
            <span>{notice.created_at.toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})}</span>
            <p className="notice-body">{notice.body}</p>
          </li>)}</ul>
        </section>
      </div>
    </MemberFrame>
  );
}
