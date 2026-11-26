import type { ReactNode } from "react";
import Link from "next/link";
import { PublicIcon } from "../public-icon";
import { adminDestinations, type AdminSection } from "../admin-destinations";

const groups = [
  { label: "Futebol", routes: ["partidas", "jogos-entre-times", "convocacoes", "artilharia"] },
  { label: "Clube", routes: ["cadastros", "contas", "comunicados"] },
] as const;

type AdminFrameProps = {
  section: AdminSection;
  title: string;
  children: ReactNode;
};

export function AdminFrame({ section, title, children }: AdminFrameProps) {
  return (
    <div className="club-home club-account">
      <div className="container club-admin-layout">
        <nav className="panel club-admin-nav" aria-label="Administração">
          <Link className="club-admin-back" href="/conta"><span aria-hidden="true">←</span> Minha conta</Link>
          <Link className="club-admin-overview-link" href={adminDestinations.overview.path} aria-current={section === "overview" ? "page" : undefined}>
            <PublicIcon name={adminDestinations.overview.icon} /><span>{adminDestinations.overview.label}</span>
          </Link>
          {groups.map(({ label, routes }) => (
            <section className="club-admin-nav-group" key={label} aria-label={label}>
              <p>{label}</p>
              <ul>
                {routes.map((key) => {
                  const { path, label: name, icon } = adminDestinations[key];
                  return (
                    <li key={key}>
                      <Link href={path} aria-current={key === section ? "page" : undefined}>
                        <PublicIcon name={icon} /><span>{name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>
        <main className="identity-page club-admin-content">
          <header className="club-account-heading"><h1>{title}</h1></header>
          {children}
        </main>
      </div>
    </div>
  );
}
