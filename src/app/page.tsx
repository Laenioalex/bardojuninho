import Image from "next/image";
import Link from "next/link";
import escudo from "../../assets/escudo-original-bar-do-juninho.jpeg";

export default function Home() {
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
        <div className="match-sections">
          <section className="panel" id="agenda" aria-labelledby="agenda-titulo">
            <h2 id="agenda-titulo">Próximo jogo</h2>
            <p>Nenhum jogo foi publicado na agenda.</p>
          </section>
          <section className="panel" id="resultados" aria-labelledby="resultados-titulo">
            <h2 id="resultados-titulo">Resultados recentes</h2>
            <p>Nenhum resultado foi publicado.</p>
          </section>
        </div>
      </main>
    </>
  );
}
