import Link from "next/link";
import { MapPin, MessageCircle, Camera } from "lucide-react";
import { NavInferior, NavTopo, type ItemNav } from "@/components/nav-links";
import { lerConfig } from "@/lib/config";
import { enderecoCompleto } from "@/lib/queries-bar";
import { linkWhatsapp } from "@/lib/format";

const ITENS: ItemNav[] = [
  { href: "/", label: "Início", icon: "Home" },
  { href: "/cardapio", label: "Cardápio", icon: "UtensilsCrossed" },
  { href: "/reservas", label: "Reservas", icon: "PartyPopper" },
  { href: "/time", label: "O Time", icon: "Trophy" },
];

export default async function BarLayout({ children }: { children: React.ReactNode }) {
  const cfg = await lerConfig();
  const insta = cfg.bar_instagram.replace(/^@/, "").trim();
  return (
    <div className="fundo-bar min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/" className="group flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/escudo.webp" alt="" className="size-11 rounded-full object-contain transition-transform group-hover:rotate-12" />
            <span className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide">
              {cfg.bar_nome}
              <span className="block text-[10px] tracking-[0.35em] text-gold">{[cfg.bar_bairro, cfg.bar_cidade].filter(Boolean).join(" · ")}</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <NavTopo itens={ITENS} />
            {cfg.bar_whatsapp && (
              <a href={linkWhatsapp(cfg.bar_whatsapp, "Oi, Juninho! Vim pelo site 😄")} target="_blank" rel="noreferrer" className="btn bg-win px-3 py-2 text-xs text-black hover:bg-win/90">
                <MessageCircle className="size-4" /> <span className="hidden sm:inline">WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="pb-24 md:pb-0">{children}</main>

      <footer className="border-t border-line bg-bg/70">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm md:grid-cols-3">
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/escudo.webp" alt="" className="size-14 rounded-full object-contain" />
            <div>
              <div className="font-display text-xl font-bold uppercase">{cfg.bar_nome}</div>
              <p className="text-muted">{cfg.bar_slogan}</p>
            </div>
          </div>
          <div className="space-y-1.5 text-muted">
            <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-gold" /> {enderecoCompleto(cfg)}</p>
            {cfg.bar_whatsapp && (
              <p className="flex items-center gap-2"><MessageCircle className="size-4 text-win" /> <a href={linkWhatsapp(cfg.bar_whatsapp)} className="hover:text-text">{cfg.bar_whatsapp}</a></p>
            )}
            {insta && (
              <p className="flex items-center gap-2"><Camera className="size-4 text-brand" /> <a href={`https://instagram.com/${insta}`} target="_blank" rel="noreferrer" className="hover:text-text">@{insta}</a></p>
            )}
          </div>
          <div className="flex flex-col gap-1.5 text-muted md:items-end">
            <Link href="/cardapio" className="hover:text-text">Cardápio</Link>
            <Link href="/reservas" className="hover:text-text">Reservas</Link>
            <Link href="/time" className="hover:text-text">⚽ {cfg.nome_clube}</Link>
            <Link href="/admin" className="text-xs hover:text-text">Área do admin</Link>
          </div>
        </div>
        <p className="pb-8 text-center text-xs text-muted/70">© {new Date().getFullYear()} {cfg.bar_nome} · Beba com moderação. Venda de bebida alcoólica proibida para menores de 18 anos.</p>
      </footer>
      <NavInferior itens={ITENS} />
    </div>
  );
}
