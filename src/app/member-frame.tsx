import type { ReactNode } from "react";
import Link from "next/link";

export function MemberFrame({ title, subtitle, children }: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="club-home club-account club-member">
      <main className="container identity-page">
        <header className="club-account-heading">
          <Link href="/conta"><span aria-hidden="true">←</span> Minha conta</Link>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </header>
        {children}
      </main>
    </div>
  );
}
