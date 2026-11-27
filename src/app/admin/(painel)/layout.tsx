import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { exigirAdmin } from "@/lib/auth";
import { acaoSair } from "../actions";
import { NavAdminInferior, NavAdminLateral } from "@/components/admin/nav-admin";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const eu = await exigirAdmin();
  return (
    <div className="lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface p-4 lg:flex">
        <Link href="/admin" className="mb-6 flex items-center gap-2.5 px-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/escudo.webp" alt="" className="size-9 rounded-full object-contain" />
          <span className="font-display text-lg font-bold uppercase leading-none">
            Bar do Juninho<span className="block text-[10px] tracking-[0.3em] text-gold">Admin</span>
          </span>
        </Link>
        <NavAdminLateral papel={eu.papel} />
        <div className="mt-auto space-y-1 border-t border-line pt-4 text-sm">
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted hover:text-text">
            <ExternalLink className="size-4" /> Ver site
          </Link>
          <form action={acaoSair}>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-muted hover:text-text">
              <LogOut className="size-4" /> Sair ({eu.nome.split(" ")[0]})
            </button>
          </form>
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur lg:hidden">
        <Link href="/admin" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/escudo.webp" alt="" className="size-8 rounded-full object-contain" />
          <span className="font-display font-bold uppercase">Admin</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link href="/" className="btn-ghost px-2.5 py-1.5 text-xs">Site</Link>
          <form action={acaoSair}><button className="btn-ghost px-2.5 py-1.5 text-xs" aria-label="Sair"><LogOut className="size-4" /></button></form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 lg:pb-12 lg:pt-8">{children}</main>
      <NavAdminInferior papel={eu.papel} />
    </div>
  );
}
