import { MemberFrame } from "../member-frame";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { currentAccount } from "../../lib/access";
import { athleteDashboard, responseLabels } from "../../lib/attendance";
import { matchDate, statusLabels } from "../../lib/matches";
import { respondForm } from "./actions";

export default async function AthletePage({
  searchParams,
}: { searchParams: Promise<{ temporada?: string; salvo?: string; erro?: string }> }) {
  const requestHeaders = await headers();
  if (!await currentAccount(requestHeaders)) redirect("/entrar");
  const { temporada, salvo, erro } = await searchParams;
  const season = typeof temporada === "string" ? temporada : "";
  const dashboard = await athleteDashboard(requestHeaders, season);
  if (!dashboard) notFound();
  const { athlete, invitations, stats, seasons } = dashboard;

  return (
    <MemberFrame title="Área do atleta" subtitle={athlete.label}>
      {salvo === "1" && <p role="status">Resposta registrada.</p>}
      {erro === "1" && <p role="alert">A resposta não foi alterada. Verifique o estado da convocação e o prazo.</p>}
      <div className="club-member-grid">
        <section className="panel">
          <h2>Minhas convocações</h2>
          {invitations.length === 0 ? <p>Você ainda não recebeu convocações.</p> : (
            <ul className="match-list">
              {invitations.map((item) => (
                <li key={item.id}>
                  <strong>Contra {item.opponent}</strong>
                  <span>{matchDate.format(item.starts_at)} · {item.venue} · {statusLabels[item.match_status]}</span>
                  <span className="club-member-badge">{responseLabels[item.response]}</span>
                  <span>{item.open ? "Responda até o horário do jogo" : "Respostas fechadas"}</span>
                  {item.open && (
                    <form className="reply-form" action={respondForm}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="version" value={item.version} />
                      {item.response !== "confirmed" && <button className="action" name="response" value="confirmed">Confirmar</button>}
                      {item.response !== "declined" && <button className="action" name="response" value="declined">Recusar</button>}
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <h2>Minhas estatísticas</h2>
          {seasons.length > 0 && (
            <form className="match-filters" action="/atleta">
              <label>Temporada
                <select name="temporada" defaultValue={seasons.some((item) => item.id === season) ? season : ""}>
                  <option value="">Todas</option>
                  {seasons.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
              <button className="action">Filtrar</button>
            </form>
          )}
          <dl className="athlete-stats">
            <div><dt>Gols</dt><dd>{stats.goals}</dd></div>
            <div><dt>Assistências</dt><dd>{stats.assists}</dd></div>
            <div><dt>Amarelos</dt><dd>{stats.yellow}</dd></div>
            <div><dt>Vermelhos</dt><dd>{stats.red}</dd></div>
          </dl>
        </section>
      </div>
    </MemberFrame>
  );
}
