import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicCharts } from "./public-charts";
import { PublicPerformance } from "./public-performance";
import { PublicRetrospective } from "./public-retrospective";
import { PublicMetricRows } from "./public-metric-rows";
import { MatchComparison, TeamMark } from "./neutral-scorecard";
import { hasNeutralDemo, neutralDemo } from "../lib/neutral-matches";
import { PublicIcon } from "./public-icon";
import { PublicShare } from "./public-share";
import { PublicCalendar } from "./public-calendar";
import escudo from "../../assets/escudo-original-bar-do-juninho.jpeg";
import { matchDate, matchMonth, matchMonthLabel, publicMatches, statusLabels } from "../lib/matches";

const club = "Bar do Juninho FC";
const percentage = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const matchDay = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit", month: "short", timeZone: "America/Sao_Paulo",
});

const paths = { overview: "/", schedule: "/jogos", results: "/resultados", stats: "/estatisticas", opponents: "/adversarios", ball: "/jogos-entre-times" };
const labels = { overview: "Visão geral", schedule: "Agenda", results: "Resultados", stats: "Estatísticas", opponents: "Adversários", ball: "Entre times" };
type Section = keyof typeof paths;
export type SeasonParams = Promise<{ temporada?: string; adversario?: string; mando?: string; situacao?: string; mes?: string }>;

type Game = Awaited<ReturnType<typeof publicMatches>>["results"][number];

function VenuePerformance({ results, home }: { results: Game[]; home: boolean }) {
  const games = results.filter((game) => game.club_is_home === home);
  const scores = games.flatMap(({ home_score, away_score }) => home_score === null || away_score === null
    ? [] : [home ? [home_score, away_score] : [away_score, home_score]]);
  const wins = scores.filter(([scored, conceded]) => scored > conceded).length;
  const draws = scores.filter(([scored, conceded]) => scored === conceded).length;
  return (
    <article className="panel">
      <h3 className="club-section-title"><PublicIcon name={home ? "overview" : "ball"} /> {home ? "Em casa" : "Fora de casa"}</h3>
      <PublicMetricRows metrics={[
        { label: "Jogos", icon: "ball", value: scores.length },
        { label: "Vitórias", icon: "results", value: wins, tone: "wins" },
        { label: "Empates", icon: "balance", value: draws, tone: "draws" },
        { label: "Derrotas", icon: "downturn", value: scores.length - wins - draws, tone: "losses" },
        { label: "Gols pró", icon: "goal", value: scores.reduce((sum, [scored]) => sum + scored, 0) },
        { label: "Gols contra", icon: "opponents", value: scores.reduce((sum, [, conceded]) => sum + conceded, 0) },
      ]} />
    </article>
  );
}

function opponentLocation(game: Game) {
  return [game.opponent_neighborhood, [game.opponent_city, game.opponent_state].filter(Boolean).join(" – ")].filter(Boolean).join(" · ");
}

function OpponentCards({ agenda, results, matchUrl, opponentUrl }: {
  agenda: Game[]; results: Game[];
  matchUrl: (id: string) => string; opponentUrl: (id: string) => string;
}) {
  const opponents = new Map<string, { name: string; location: string; count: number; next?: Game; latest?: Game }>();
  for (const game of [...agenda, ...results]) {
    const opponent = opponents.get(game.opponent_id) ?? {
      name: game.opponent,
      location: opponentLocation(game),
      count: 0,
    };
    if (game.status === "finalized") {
      opponent.count++;
      opponent.latest ??= game;
    } else if (game.status === "confirmed" || game.status === "scheduled") {
      opponent.next ??= game;
    }
    opponents.set(game.opponent_id, opponent);
  }
  if (opponents.size === 0) return <p className="panel club-public-list">Nenhum adversário em partidas publicadas nesta seleção.</p>;
  return (
    <ul className="club-opponent-list club-public-list">
      {[...opponents.entries()].sort(([, a], [, b]) => a.name.localeCompare(b.name, "pt-BR")).map(([id, opponent]) => (
        <li className="panel" key={id}>
          <h2><Link href={opponentUrl(id)}>{opponent.name}</Link></h2>
          {opponent.location && <p>{opponent.location}</p>}
          <p>{opponent.count} {opponent.count === 1 ? "jogo finalizado" : "jogos finalizados"}</p>
          <div className="club-opponent-links">
            {opponent.next && <Link href={matchUrl(opponent.next.id)}>Ver próximo jogo</Link>}
            {opponent.latest && <Link href={matchUrl(opponent.latest.id)}>Ver último resultado</Link>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function OpponentHistory({ agenda, results, matchUrl }: {
  agenda: Game[]; results: Game[]; matchUrl: (id: string) => string;
}) {
  const totals = { wins: 0, draws: 0, losses: 0 };
  for (const game of results) {
    if (game.home_score === null || game.away_score === null) continue;
    const [scored, conceded] = game.club_is_home ? [game.home_score, game.away_score] : [game.away_score, game.home_score];
    if (scored > conceded) totals.wins++;
    else if (scored === conceded) totals.draws++;
    else totals.losses++;
  }
  return (
    <div className="club-public-list club-opponent-history">
      <section className="panel retrospective" aria-labelledby="confrontos-retrospecto">
        <h2 id="confrontos-retrospecto">Retrospecto do clube</h2>
        <dl>
          <div><dt>Finalizados</dt><dd>{results.length}</dd></div>
          <div className="wins"><dt>Vitórias</dt><dd>{totals.wins}</dd></div>
          <div className="draws"><dt>Empates</dt><dd>{totals.draws}</dd></div>
          <div className="losses"><dt>Derrotas</dt><dd>{totals.losses}</dd></div>
        </dl>
      </section>
      <div className="match-sections">
        <section className="panel">
          <h2>Agenda de confrontos</h2>
          {agenda.length === 0 ? <p>Nenhuma partida na agenda.</p> : (
            <ul className="match-list">
              {agenda.map((game) => (
                <li key={game.id}>
                  <Link className="club-match-link" href={matchUrl(game.id)}>{matchDate.format(game.starts_at)}</Link>
                  <span>{game.venue} · {statusLabels[game.status]}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <h2>Resultados dos confrontos</h2>
          {results.length === 0 ? <p>Nenhum confronto finalizado.</p> : (
            <ul className="match-list">
              {results.map((game) => (
                <li key={game.id}>
                  <Link className="club-match-link" href={matchUrl(game.id)}>
                    {club} {game.club_is_home ? game.home_score : game.away_score} × {game.club_is_home ? game.away_score : game.home_score} {game.opponent}
                  </Link>
                  <span>{matchDate.format(game.starts_at)} · {game.club_is_home ? "Em casa" : "Fora de casa"}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export async function PublicDashboard({ section, searchParams, matchId, opponentId }: {
  section: Section;
  searchParams: SeasonParams;
  matchId?: string;
  opponentId?: string;
}) {
  const { temporada, adversario, mando, situacao, mes } = await searchParams;
  const demo = hasNeutralDemo();
  if (section === "ball" && !demo) notFound();
  const sample = section === "ball" ? await neutralDemo() : [];
  const { seasons, agenda, results, summary } = await publicMatches(typeof temporada === "string" ? temporada : "");
  const nextMatch = agenda.find((match) => match.status === "scheduled" || match.status === "confirmed");
  const selectedSeason = seasons.find((item) => item.id === temporada);
  const suffix = selectedSeason ? "?temporada=" + encodeURIComponent(selectedSeason.id) : "";
  const overview = section === "overview";
  const matchList = !matchId && (section === "schedule" || section === "results");
  const availableGames = section === "results" ? results : agenda;
  const opponentOptions = new Map(availableGames.map((game) => [game.opponent_id, game.opponent]));
  const statusOptions = [...new Set(agenda.map((game) => game.status))];
  const opponentFilter = adversario && opponentOptions.has(adversario) ? adversario : "";
  const venueFilter = mando === "casa" || mando === "fora" ? mando : "";
  const statusFilter = section === "schedule" ? statusOptions.find((status) => status === situacao) : undefined;
  const monthFilter = matchList && typeof mes === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(mes) ? mes : "";
  const months = [...new Set(availableGames.map((game) => matchMonth(game.starts_at)))];
  if (monthFilter && !months.includes(monthFilter)) months.push(monthFilter);
  const filteredGames = matchList ? availableGames.filter((game) => (
    (!opponentFilter || game.opponent_id === opponentFilter) &&
    (!venueFilter || game.club_is_home === (venueFilter === "casa")) &&
    (!statusFilter || game.status === statusFilter) &&
    (!monthFilter || matchMonth(game.starts_at) === monthFilter)
  )) : [];
  const agendaRows = matchList ? filteredGames : agenda.slice(0, 3);
  const agendaGroups = new Map<string, Game[]>();
  for (const game of agendaRows) {
    const month = overview ? "" : matchMonth(game.starts_at);
    const group = agendaGroups.get(month) ?? [];
    group.push(game);
    agendaGroups.set(month, group);
  }
  const agendaCalendar = new URLSearchParams();
  if (selectedSeason) agendaCalendar.set("temporada", selectedSeason.id);
  if (opponentFilter) agendaCalendar.set("adversario", opponentFilter);
  if (venueFilter) agendaCalendar.set("mando", venueFilter);
  if (statusFilter) agendaCalendar.set("situacao", statusFilter);
  const calendarFilters = agendaCalendar.toString();
  const openCalendar = new URLSearchParams(calendarFilters);
  openCalendar.set("mes", matchMonth(agendaRows[0]?.starts_at ?? new Date()));
  if (monthFilter) agendaCalendar.set("mes", monthFilter);
  const resultRows = matchList ? filteredGames : results.slice(0, 3);
  const match = matchId ? agenda.find((game) => game.id === matchId) ?? results.find((game) => game.id === matchId) : undefined;
  if (matchId && !match) notFound();
  const matchUrl = (id: string) => paths.schedule + "/" + id + suffix;
  const opponentUrl = (id: string) => paths.opponents + "/" + id + suffix;
  const opponentAgenda = opponentId ? agenda.filter((game) => game.opponent_id === opponentId) : [];
  const opponentResults = opponentId ? results.filter((game) => game.opponent_id === opponentId) : [];
  let opponent: Game | undefined = opponentAgenda[0] ?? opponentResults[0];
  if (opponentId && !opponent && selectedSeason) {
    const all = await publicMatches("");
    opponent = [...all.agenda, ...all.results].find((game) => game.opponent_id === opponentId);
  }
  if (opponentId && !opponent) notFound();
  return (
    <div className="club-home club-public">
      <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
      <header className="site-header club-portal-header">
        <div className="container club-portal-top">
          <Link className="club-name" href="/">
            <Image src={escudo} alt="" width={36} height={36} unoptimized />
            {club}
          </Link>
          <nav className="club-portal-nav" aria-label="Navegação principal">
            {(Object.keys(paths) as Section[]).filter((key) => key !== "ball" || demo).map((key) => (
              <Link href={paths[key] + suffix} key={key} aria-current={!match && section === key ? "page" : undefined}>
                <PublicIcon name={key} />
                <span>{labels[key]}</span>
              </Link>
            ))}
          </nav>
          {!demo && <Link className="club-portal-login" href="/conta">Minha conta <span aria-hidden="true">↗</span></Link>}
        </div>
      </header>
        <main className={`container club-portal-main${overview ? " club-portal-overview" : ""}`} id="conteudo" tabIndex={-1}>
          {process.env.MATCHES_DEMO === "1" && <p className="preview-notice">Prévia local · dados fictícios</p>}
          {match ? (
            <article className="club-match-detail panel" aria-labelledby="match-title">
              <Link href={(match.status === "finalized" ? paths.results : paths.schedule) + suffix}>
                <span aria-hidden="true">← </span>{match.status === "finalized" ? "Resultados" : "Agenda"}
              </Link>
              <h1 id="match-title">Ficha da partida</h1>
              <div className="club-detail-score">
                <strong>{match.club_is_home ? club : match.opponent}</strong>
                <b>{match.status === "finalized" ? `${match.home_score} × ${match.away_score}` : "×"}</b>
                <strong>{match.club_is_home ? match.opponent : club}</strong>
              </div>
              <dl>
                <div><dt>Situação</dt><dd>{statusLabels[match.status]}</dd></div>
                <div><dt>Data e hora</dt><dd><time dateTime={match.starts_at.toISOString()}>{matchDate.format(match.starts_at)}</time></dd></div>
                <div><dt>Local</dt><dd>{[
                  match.venue, match.venue_neighborhood, [match.venue_city, match.venue_state].filter(Boolean).join(" – "),
                ].filter(Boolean).join(" · ")}</dd></div>
                <div><dt>Mando do clube</dt><dd>{match.club_is_home ? "Em casa" : "Fora de casa"}</dd></div>
                <div><dt>Temporada</dt><dd>{match.season}</dd></div>
              </dl>
              <div className="club-calendar-actions">
                {match.status === "confirmed" && (
                  <a className="action" href={`/jogos/${match.id}/calendario`} download>
                    Adicionar ao calendário <span aria-hidden="true">↓</span>
                  </a>
                )}
                <PublicShare key={matchUrl(match.id)} path={matchUrl(match.id)} />
              </div>
            </article>
          ) : overview ? (
            <div className="club-feature">
              <section className="hero" aria-labelledby="titulo">
                <div>
                  <h1 id="titulo">Bar do Juninho <em>FC</em></h1>
                  <p>Agenda, placares e estatísticas.</p>
                  <Link className="action" href={paths.schedule + suffix}>Ver agenda <span aria-hidden="true">↗</span></Link>
                </div>
                <div className="club-field">
                  <Image className="crest" src={escudo} alt={`Escudo do ${club}`} unoptimized preload />
                </div>
              </section>
              <section className="club-next" aria-labelledby="proximo-jogo">
                <div className="club-next-header">
                  <h2 className="club-section-title" id="proximo-jogo"><PublicIcon name="ball" /> Próximo jogo</h2>
                  {nextMatch && <span className="club-match-status">{statusLabels[nextMatch.status]}</span>}
                </div>
                {nextMatch ? (
                  <div className="club-next-fixture">
                    <div className="club-portal-matchup">
                      {[true, false].map((home) => {
                        const own = home === nextMatch.club_is_home;
                        return (
                          <div key={String(home)} className={home ? "club-match-home" : "club-match-away"}>
                            {own ? <Image src={escudo} alt="" width={42} height={42} unoptimized /> : <PublicIcon name="opponents" />}
                            <strong>{own ? club : nextMatch.opponent}</strong>
                          </div>
                        );
                      })}
                      <span className="club-match-versus" aria-label="contra">×</span>
                    </div>
                    <p className="club-match-meta"><time dateTime={nextMatch.starts_at.toISOString()}>{matchDate.format(nextMatch.starts_at)}</time><span>{nextMatch.venue}</span></p>
                  </div>
                ) : (
                  <div className="club-next-fixture">
                    <strong>Nenhum jogo anunciado</strong>
                  </div>
                )}
                {nextMatch && <Link href={matchUrl(nextMatch.id)}>Ver partida <span aria-hidden="true">↗</span></Link>}
              </section>
            </div>
          ) : (
            <header className="club-account-heading club-public-heading">
              {opponent && <Link className="club-match-link" href={paths.opponents + suffix}>← Adversários</Link>}
              <div className="club-page-title"><PublicIcon name={section} /><h1>{section === "ball" ? "Jogos entre times" : opponent?.opponent ?? labels[section]}</h1></div>
              {opponent && opponentLocation(opponent) && <p>{opponentLocation(opponent)}</p>}
              {section !== "ball" && <p>{selectedSeason?.label ?? "Todas as temporadas publicadas"}</p>}
              {opponentId && <PublicShare key={opponentUrl(opponentId)} path={opponentUrl(opponentId)} />}
            </header>
          )}
          {(overview || section === "stats") && (
            <section className="club-portal-panorama" aria-labelledby="panorama-titulo">
              {overview ? (
                <div className="club-section-heading">
                  <h2 id="panorama-titulo">Panorama da temporada</h2>
                  <Link href={paths.stats + suffix}>Abrir estatísticas <span aria-hidden="true">↗</span></Link>
                </div>
              ) : <h2 className="club-chart-sr-only" id="panorama-titulo">Indicadores da temporada</h2>}
              <dl className="club-kpi-grid" aria-label="Indicadores da temporada">
                <div><PublicIcon name="ball" /><dt>Jogos finalizados</dt><dd>{summary.games}</dd></div>
                <div><PublicIcon name="results" /><dt>Vitórias</dt><dd>{summary.wins}</dd></div>
                <div><PublicIcon name="stats" /><dt>Aproveitamento</dt><dd>{summary.rate === null ? "—" : percentage.format(summary.rate)}</dd></div>
              </dl>
            </section>
          )}
          {!match && section !== "ball" && seasons.length > 0 && (
            <form className={matchList ? "match-filters club-match-filters panel" : "match-filters"} action={opponentId ? paths.opponents + "/" + opponentId : paths[section]}>
              <label>Temporada
                <select name="temporada" defaultValue={selectedSeason?.id ?? ""}>
                  <option value="">Todas</option>
                  {seasons.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
              {matchList && (
                <>
                  <label>Adversário
                    <select name="adversario" defaultValue={opponentFilter}>
                      <option value="">Todos</option>
                      {[...opponentOptions].sort(([, a], [, b]) => a.localeCompare(b, "pt-BR")).map(([id, name]) => (
                        <option key={id} value={id}>{name}</option>
                      ))}
                    </select>
                  </label>
                  <label>Mando
                    <select name="mando" defaultValue={venueFilter}>
                      <option value="">Todos</option>
                      <option value="casa">Em casa</option>
                      <option value="fora">Fora de casa</option>
                    </select>
                  </label>
                  <label>Mês
                    <select name="mes" defaultValue={monthFilter}>
                      <option value="">Todos</option>
                      {months.map((month) => (
                        <option key={month} value={month}>{matchMonthLabel.format(new Date(month + "-15T12:00:00Z"))}</option>
                      ))}
                    </select>
                  </label>
                  {section === "schedule" && (
                    <label>Situação
                      <select name="situacao" defaultValue={statusFilter ?? ""}>
                        <option value="">Todas</option>
                        {statusOptions.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                      </select>
                    </label>
                  )}
                </>
              )}
              <div className="club-filter-actions">
                <button className="action">Filtrar</button>
                {matchList && (selectedSeason || opponentFilter || venueFilter || statusFilter || monthFilter) && (
                  <Link href={paths[section]}>Limpar filtros</Link>
                )}
              </div>
            </form>
          )}
          {!match && (overview || section === "schedule" || section === "results") && (
            <div className={overview ? "match-sections" : "club-public-list"}>
              {(overview || section === "schedule") && (
                <section className="panel" id="agenda" aria-labelledby="agenda-titulo">
                  <div className="club-section-heading">
                    <h2 className="club-section-title" id="agenda-titulo"><PublicIcon name="schedule" /> Agenda</h2>
                    {overview && <Link href={paths.schedule + suffix}>Agenda completa <span aria-hidden="true">↗</span></Link>}
                  </div>
                  {monthFilter && <PublicCalendar month={monthFilter} matches={agendaRows} filters={calendarFilters} />}
                  {!overview && !monthFilter && (
                    <Link className="club-agenda-export club-calendar-open" href={`/jogos?${openCalendar}#agenda`}>Abrir calendário</Link>
                  )}
                  {!overview && agendaRows.some((game) => game.status === "confirmed") && (
                    <a className="club-match-link club-agenda-export" href={`/jogos/calendario?${agendaCalendar}`} download>
                      Baixar jogos confirmados <span aria-hidden="true">↓</span>
                    </a>
                  )}
                  {agendaRows.length === 0 ? <p>{agenda.length ? "Nenhum jogo corresponde aos filtros." : "Nenhum jogo foi publicado na agenda."}</p> : (
                    [...agendaGroups].map(([month, games]) => (
                      <div className="club-agenda-month" key={month}>
                      {month && <h3>{matchMonthLabel.format(games[0].starts_at)}</h3>}
                      <ul className="match-list">
                        {games.map((match) => (
                          <li className="club-agenda-row" id={`agenda-${match.id}`} key={match.id}>
                            <span className="club-date-tile" aria-hidden="true">{matchDay.format(match.starts_at)}</span>
                            <div>
                              <Link className="club-match-link" href={matchUrl(match.id)}><strong>{match.club_is_home ? club : match.opponent} × {match.club_is_home ? match.opponent : club}</strong></Link>
                              <span><time dateTime={match.starts_at.toISOString()}>{matchDate.format(match.starts_at)}</time> · {match.venue}</span>
                              <span>{match.club_is_home ? "Em casa" : "Fora de casa"} · {statusLabels[match.status]}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                      </div>
                      ))
                  )}
                </section>
              )}
              {(overview || section === "results") && (
                <section className="panel" id="resultados" aria-labelledby="resultados-titulo">
                  <div className="club-section-heading">
                    <h2 className="club-section-title" id="resultados-titulo"><PublicIcon name="results" /> {overview ? "Últimos placares" : "Resultados publicados"}</h2>
                    {overview && <Link href={paths.results + suffix}>Todos os resultados <span aria-hidden="true">↗</span></Link>}
                  </div>
                  {resultRows.length === 0 ? <p>{results.length ? "Nenhum resultado corresponde aos filtros." : "Nenhum resultado foi publicado."}</p> : (
                    <ul className="match-list">
                      {resultRows.map((match) => (
                        <li className="club-result-row" key={match.id}>
                          <Link className="club-score club-match-link" href={matchUrl(match.id)}>
                            <span>{match.club_is_home ? club : match.opponent}</span>
                            <b>{match.home_score} × {match.away_score}</b>
                            <span>{match.club_is_home ? match.opponent : club}</span>
                          </Link>
                          <span><time dateTime={match.starts_at.toISOString()}>{matchDate.format(match.starts_at)}</time> · {match.venue}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>
          )}
          {(overview || section === "stats") && <PublicRetrospective summary={summary} />}
          {section === "opponents" && (opponent
            ? <OpponentHistory agenda={opponentAgenda} results={opponentResults} matchUrl={matchUrl} />
            : <OpponentCards agenda={agenda} results={results} matchUrl={matchUrl} opponentUrl={opponentUrl} />)}
          {section === "ball" && (
            <section className="club-public-list" aria-label="Confrontos fictícios">
              {sample.length === 0 && <p className="panel">Nenhum confronto demonstrativo disponível.</p>}
              {sample.map((game) => (
                  <article className="panel club-neutral-card club-portal-showcase" key={game.id}>
                  <p>{matchDate.format(game.starts_at)} · {game.venue}</p>
                  <div className="club-detail-score">
                    <TeamMark name={game.home} id="" crest={false} />
                    <b>{game.home_score} × {game.away_score}</b>
                    <TeamMark name={game.away} id="" crest={false} />
                  </div>
                  <MatchComparison match={game} />
                  <h2>Gols do confronto</h2>
                  <ol className="match-list">
                    {game.goals.map((goal, index) => (
                      <li key={index}>
                        <strong>{goal.scorer ?? "Autor não informado"}</strong>
                        <span>{goal.side === "home" ? game.home : game.away}{goal.minute !== null && ` · ${goal.minute} min`}</span>
                      </li>
                    ))}
                  </ol>
                </article>
              ))}
            </section>
          )}
          {section === "stats" && <PublicPerformance results={results} />}
          {section === "stats" && <PublicCharts results={results} />}
          {section === "stats" && (
            <section className="club-public-list" aria-labelledby="mando-titulo">
              <h2 id="mando-titulo">Desempenho por mando</h2>
              <div className="club-venue-grid">
                <VenuePerformance results={results} home />
                <VenuePerformance results={results} home={false} />
              </div>
            </section>
          )}
        </main>
      <footer className="club-public-footer">
        <div className="container">
          <strong>{club}</strong>
          <nav aria-label="Rodapé">
            <Link href={paths.schedule + suffix}>Agenda</Link>
            <Link href={paths.results + suffix}>Resultados</Link>
            {!demo && <Link href="/conta">Minha conta</Link>}
          </nav>
        </div>
      </footer>
    </div>
  );
}
