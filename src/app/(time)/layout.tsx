import Link from "next/link";
import { Camera } from "lucide-react";
import { NavInferior, NavTopo, type ItemNav } from "@/components/nav-links";
import { lerConfig } from "@/lib/config";

const ITENS: ItemNav[] = [
  { href: "/time", label: "Time", icon: "Home" },
  { href: "/time/jogos", label: "Jogos", icon: "CalendarDays" },
  { href: "/time/elenco", label: "Elenco", icon: "Users" },
  { href: "/time/estatisticas", label: "Números", icon: "BarChart3" },
  { href: "/time/adversarios", label: "Rivais", icon: "Shield" },
];

export default async function TimeLayout({ children }: { children: React.ReactNode }) {
  const cfg = await lerConfig();
  const insta = cfg.instagram.replace(/^@/, "").trim();
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/time" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/escudo.webp" alt="" className="size-10 rounded-full object-contain" />
            <span className="font-display text-xl font-bold uppercase leading-none tracking-wide">
              {cfg.nome_curto}
              <span className="block text-[11px] tracking-[0.3em] text-gold">Futebol Clube</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <NavTopo itens={[...ITENS, { href: "/time/estatuto", label: "Estatuto", icon: "ScrollText" }]} />
            <Link href="/" className="btn-ghost px-3 py-1.5 text-xs">🍺 O Bar</Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-10 pt-6 md:pb-16">{children}</main>
      <footer className="mx-auto flex max-w-6xl flex-col gap-3 border-t border-line px-4 pb-28 pt-6 text-xs text-muted md:flex-row md:items-center md:justify-between md:pb-6">
        <span>© {new Date().getFullYear()} {cfg.nome_clube} · {cfg.slogan}</span>
        <span className="flex flex-wrap gap-x-4 gap-y-2">
          {insta && (
            <a href={`https://instagram.com/${insta}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-semibold text-gold hover:underline">
              <Camera className="size-3.5" /> @{insta}
            </a>
          )}
          <Link href="/" className="hover:text-text">Bar do Juninho</Link>
          <Link href="/time/estatuto" className="hover:text-text">Estatuto</Link>
          <Link href="/admin" className="hover:text-text">Área do admin</Link>
        </span>
      </footer>
      <NavInferior itens={ITENS} />
    </>
  );
}
