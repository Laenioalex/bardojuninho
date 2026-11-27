"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, Home, Shield, Users, ScrollText, UtensilsCrossed, PartyPopper, Trophy, MapPin, type LucideIcon } from "lucide-react";

export type ItemNav = { href: string; label: string; icon: keyof typeof ICONES };

const ICONES: Record<string, LucideIcon> = { Home, CalendarDays, Users, BarChart3, Shield, ScrollText, UtensilsCrossed, PartyPopper, Trophy, MapPin };

function ativo(path: string, href: string) {
  // a raiz de cada seção ("/" e "/time") só fica ativa na própria página
  return href === "/" || href === "/time" ? path === href : path.startsWith(href);
}

export function NavTopo({ itens }: { itens: ItemNav[] }) {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {itens.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${ativo(path, i.href) ? "bg-brand/15 text-gold" : "text-muted hover:text-text"}`}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export function NavInferior({ itens }: { itens: ItemNav[] }) {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="grid" style={{ gridTemplateColumns: `repeat(${itens.length}, 1fr)` }}>
        {itens.map((i) => {
          const Icone = ICONES[i.icon];
          const on = ativo(path, i.href);
          return (
            <Link key={i.href} href={i.href} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${on ? "text-gold" : "text-muted"}`}>
              <Icone className="size-5" strokeWidth={on ? 2.4 : 1.8} />
              {i.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
