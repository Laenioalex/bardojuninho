import { adminNavigationDenied, adminPageHeaders } from "../admin-navigation";
import { MatchComparison, TeamMark } from "../../neutral-scorecard";
import Link from "next/link";
import { matchDate, matchMonth, matchMonthLabel } from "../../../lib/matches";
import { neutralMatchAdmin, neutralMetrics } from "../../../lib/neutral-matches";
import { AdminFrame } from "../admin-frame";
import { saveNeutralForm } from "./actions";

type View = NonNullable<Awaited<ReturnType<typeof neutralMatchAdmin>>>;
type Match = View["matches"][number];

function MatchFields({ match, operation }: { match: Match; operation: string }) {
  return (
    <>
      <input type="hidden" name="id" value={match.id} />
      <input type="hidden" name="version" value={match.version} />
      <input type="hidden" name="operation" value={operation} />
      {match.home_score !== null && <label>Justificativa<input name="reason" maxLength={500} required /></label>}
    </>
  );
}

function MatchCard({ match, goals }: { match: Match; goals: View["goals"] }) {
  return (
    <article className="panel club-neutral-card">
      <p><time dateTime={match.starts_at.toISOString()}>{matchDate.format(match.starts_at)}</time>{match.venue && ` · ${match.venue}`}</p>
      <div className="club-detail-score">
        <TeamMark name={match.home} id={match.home_id} crest={match.home_crest} />
        <b>{match.home_score === null ? "×" : `${match.home_score} × ${match.away_score}`}</b>
        <TeamMark name={match.away} id={match.away_id} crest={match.away_crest} />
      </div>
      <MatchComparison match={match} />
      <h3>Gols registrados</h3>
      {goals.length ? (
        <ol className="match-list">
          {goals.map((goal) => (
            <li key={goal.id}>
              <strong>{goal.scorer ?? "Autor não informado"}</strong>
              <span>{goal.side === "home" ? match.home : match.away}{goal.minute !== null && ` · ${goal.minute} min`}</span>
              <details>
                <summary>Corrigir registro</summary>
                <form className="identity-form" action={saveNeutralForm}>
                  <MatchFields match={match} operation="remove_goal" />
                  <input type="hidden" name="goal_id" value={goal.id} />
                  <button className="action">Remover gol do registro</button>
                </form>
              </details>
            </li>
          ))}
        </ol>
      ) : <p>Nenhum gol detalhado.</p>}
      {match.started && (
        <div className="club-account-grid club-neutral-edit">
          <details>
            <summary>Editar placar e estatísticas</summary>
            <form className="identity-form" action={saveNeutralForm}>
              <MatchFields match={match} operation="stats" />
              <p>Os dois campos do placar devem ser preenchidos juntos. Os demais são opcionais.</p>
              {(["home", "away"] as const).map((side) => (
                <fieldset key={side}>
                  <legend>{match[side]}</legend>
                  <label>Gols<input name={side + "_score"} type="number" min={0} defaultValue={match[`${side}_score`] ?? ""} /></label>
                  {neutralMetrics.map(([key, label]) => (
                    <label key={key}>{label}<input name={`${side}_${key}`} type="number" min={0} defaultValue={match[`${side}_${key}`] ?? ""} /></label>
                  ))}
                </fieldset>
              ))}
              <button className="action">Salvar placar e estatísticas</button>
            </form>
          </details>
          <details>
            <summary>Detalhar um gol</summary>
            <form className="identity-form" action={saveNeutralForm}>
              <MatchFields match={match} operation="goal" />
              <label>Time<select name="side" required defaultValue=""><option value="">Selecione</option><option value="home">{match.home}</option><option value="away">{match.away}</option></select></label>
              <label>Quem marcou (opcional)<input name="scorer" maxLength={120} /></label>
              <label>Minuto (opcional)<input name="minute" type="number" min={0} /></label>
              <button className="action">Registrar gol</button>
            </form>
          </details>
        </div>
      )}
    </article>
  );
}

export default async function NeutralMatchesPage({ searchParams }: {
  searchParams: Promise<{ salvo?: string; erro?: string; equipe?: string; mes?: string; placar?: string }>;
}) {
  const requestHeaders = await adminPageHeaders();
  const view = await neutralMatchAdmin(requestHeaders);
  if (!view) return adminNavigationDenied(requestHeaders, "jogos-entre-times");
  const { salvo, erro, equipe, mes, placar } = await searchParams;
  const teams = new Map<string, string>();
  const months = new Set<string>();
  const goalsByMatch = new Map<string, View["goals"]>();
  for (const match of view.matches) {
    teams.set(match.home_id, match.home);
    teams.set(match.away_id, match.away);
    months.add(matchMonth(match.starts_at));
  }
  for (const goal of view.goals) {
    const goals = goalsByMatch.get(goal.match_id) ?? [];
    goals.push(goal);
    goalsByMatch.set(goal.match_id, goals);
  }
  const teamFilter = equipe && teams.has(equipe) ? equipe : "";
  const monthFilter = mes && months.has(mes) ? mes : "";
  const scoreFilter = placar === "registrado" || placar === "pendente" ? placar : "";
  const matches = view.matches.filter((match) => (
    (!teamFilter || match.home_id === teamFilter || match.away_id === teamFilter) &&
    (!monthFilter || matchMonth(match.starts_at) === monthFilter) &&
    (!scoreFilter || (match.home_score !== null) === (scoreFilter === "registrado"))
  ));

  return (
    <AdminFrame section="jogos-entre-times" title="Jogos entre times">
      {salvo === "1" && <p role="status">Registro atualizado.</p>}
      {erro === "1" && <p role="alert">Não foi possível salvar. Confira os campos, o placar e se a ficha está atualizada.</p>}
      <details className="panel club-neutral-create" open={!view.matches.length}>
        <summary>Novo confronto</summary>
        <p>Use <Link href="/admin/cadastros#adversarios">Cadastros do clube</Link> para adicionar times ou escudos.</p>
        {view.teams.length < 2 ? <p>Cadastre dois times ativos para registrar um confronto.</p> : (
          <form className="identity-form" action={saveNeutralForm}>
            <input type="hidden" name="operation" value="create" />
            {(["home", "away"] as const).map((side) => (
              <label key={side}>{side === "home" ? "Mandante" : "Visitante"}
                <select name={side} defaultValue="" required>
                  <option value="">Selecione o time</option>
                  {view.teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                </select>
              </label>
            ))}
            <label>Data e hora de São Paulo<input type="datetime-local" name="starts_at" required /></label>
            <label>Local (opcional)<input name="venue" maxLength={140} /></label>
            <button className="action">Cadastrar confronto</button>
          </form>
        )}
      </details>
      <section className="club-neutral-directory" aria-labelledby="confrontos-cadastrados">
        <div className="club-section-heading">
          <h2 id="confrontos-cadastrados">Confrontos cadastrados</h2>
          <p>{matches.length} de {view.matches.length}</p>
        </div>
        {view.matches.length > 0 && (
          <form className="panel match-filters club-match-filters" action="/admin/jogos-entre-times">
            <label>Equipe
              <select name="equipe" defaultValue={teamFilter}>
                <option value="">Todas</option>
                {[...teams].sort(([, a], [, b]) => a.localeCompare(b, "pt-BR")).map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
            </label>
            <label>Mês
              <select name="mes" defaultValue={monthFilter}>
                <option value="">Todos</option>
                {[...months].map((month) => (
                  <option key={month} value={month}>{matchMonthLabel.format(new Date(month + "-15T12:00:00Z"))}</option>
                ))}
              </select>
            </label>
            <label>Placar
              <select name="placar" defaultValue={scoreFilter}>
                <option value="">Todos</option>
                <option value="registrado">Registrado</option>
                <option value="pendente">Pendente</option>
              </select>
            </label>
            <div className="club-filter-actions">
              <button className="action">Filtrar</button>
              {(teamFilter || monthFilter || scoreFilter) && <Link href="/admin/jogos-entre-times">Limpar filtros</Link>}
            </div>
          </form>
        )}
        {matches.length === 0 && <p>{view.matches.length ? "Nenhum confronto corresponde aos filtros." : "Nenhum confronto registrado."}</p>}
        {matches.map((match) => <MatchCard key={match.id} match={match} goals={goalsByMatch.get(match.id) ?? []} />)}
      </section>
    </AdminFrame>
  );
}
