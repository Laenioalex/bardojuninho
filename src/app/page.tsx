import Image from "next/image";
import Link from "next/link";
import escudo from "../../assets/escudo-original-bar-do-juninho.jpeg";
import { matchDate, publicMatches, statusLabels } from "../lib/matches";

const club = "Bar do Juninho FC";
const percentage = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export default async function Home({ searchParams }: { searchParams: Promise<{ temporada?: string }> }) {
  const { temporada } = await searchParams;
  const { seasons, agenda, results, summary } = await publicMatches(typeof temporada === "string" ? temporada : "");
  return (
    <>
      <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
      <header className="site-header">
        <div className="container header-content">
          <Link className="club-name" href="/">Bar do Juninho FC</Link>
          <nav aria-label="Navegação principal">
            <a href="#agenda">Agenda</a>
            <a href="#resultados">Resultados</a>
            <Link href="/entrar">Entrar</Link>
          </nav>
        </div>
      </header>
      <main className="container" id="conteudo" tabIndex={-1}>
        {process.env.MATCHES_DEMO === "1" && <p className="preview-notice">Prévia local · dados fictícios</p>}
        <section className="hero" aria-labelledby="titulo">
          <div>
            <h1 id="titulo">Bar do Juninho FC</h1>
            <p>Acompanhe os próximos jogos e os resultados do clube.</p>
            <a className="action" href="#agenda">Ver agenda <span aria-hidden="true">↓</span></a>
          </div>
          <Image
            className="crest"
            src={escudo}
            alt="Escudo do Bar do Juninho FC"
            sizes="(max-width: 640px) 144px, 224px"
            unoptimized
            preload
          />
        </section>
        {seasons.length > 0 && (
          <form className="match-filters" action="/#agenda">
            <label>Temporada
              <select name="temporada" defaultValue={seasons.some((item) => item.id === temporada) ? temporada : ""}>
                <option value="">Todas</option>
                {seasons.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            <button className="action">Filtrar</button>
          </form>
        )}
        <div className="match-sections">
          <section className="panel" id="agenda" aria-labelledby="agenda-titulo">
            <h2 id="agenda-titulo">Agenda</h2>
            {agenda.length === 0 ? <p>Nenhum jogo foi publicado na agenda.</p> : (
              <ul className="match-list">
                {agenda.map((match) => (
                  <li key={match.id}>
                    <strong>{match.club_is_home ? club : match.opponent} × {match.club_is_home ? match.opponent : club}</strong>
                    <span>{statusLabels[match.status]} · {matchDate.format(match.starts_at)} · {match.venue}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="panel" id="resultados" aria-labelledby="resultados-titulo">
            <h2 id="resultados-titulo">Resultados recentes</h2>
            {results.length === 0 ? <p>Nenhum resultado foi publicado.</p> : (
              <ul className="match-list">
                {results.slice(0, 8).map((match) => (
                  <li key={match.id}>
                    <strong>{match.club_is_home ? club : match.opponent} {match.home_score} × {match.away_score} {match.club_is_home ? match.opponent : club}</strong>
                    <span>{matchDate.format(match.starts_at)} · {match.venue}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <section className="panel retrospective" aria-labelledby="retrospecto">
          <h2 id="retrospecto">Retrospecto</h2>
          <dl>
            <div><dt>Jogos</dt><dd>{summary.games}</dd></div>
            <div><dt>Vitórias</dt><dd>{summary.wins}</dd></div>
            <div><dt>Empates</dt><dd>{summary.draws}</dd></div>
            <div><dt>Derrotas</dt><dd>{summary.losses}</dd></div>
            <div><dt>Gols pró</dt><dd>{summary.gf}</dd></div>
            <div><dt>Gols contra</dt><dd>{summary.ga}</dd></div>
            <div><dt>Saldo</dt><dd>{summary.gf - summary.ga}</dd></div>
            <div><dt>Pontos</dt><dd>{summary.points}</dd></div>
            <div><dt>Aproveitamento</dt><dd>{summary.rate === null ? "—" : percentage.format(summary.rate)}</dd></div>
          </dl>
        </section>
      </main>
    </>
  );
}
