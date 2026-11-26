import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import escudo from "../../assets/escudo-original-bar-do-juninho.jpeg";

type AccessLayoutProps = {
  title: string;
  children: ReactNode;
  back?: { href: string; label: string };
  links?: ReactNode;
};

export function AccessLayout({ title, children, back, links }: AccessLayoutProps) {
  return (
    <main className="club-access">
      <div className="container club-access-grid">
        <div className="club-access-brand">
          <Link href="/">
            <Image src={escudo} alt="" unoptimized />
            <span>Bar do Juninho <em>FC</em></span>
          </Link>
        </div>
        <section className="club-access-panel" aria-labelledby="access-title">
          {back && <Link className="club-access-back" href={back.href}><span aria-hidden="true">←</span> {back.label}</Link>}
          <h1 id="access-title">{title}</h1>
          {children}
          {links && <nav className="club-access-links" aria-label="Opções de acesso">{links}</nav>}
        </section>
      </div>
    </main>
  );
}
