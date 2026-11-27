"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { GRUPOS, atalhosPara, itemAtivo, itensPara, type Grupo, type Papel } from "./itens-admin";

export function NavAdminLateral({ papel }: { papel: Papel }) {
  const path = usePathname();
  const itens = itensPara(papel);
  const ordem: Grupo[] = ["geral", "bar", "time"];
  return (
    <nav className="space-y-4">
      {ordem.map((g) => {
        const doGrupo = itens.filter((i) => i.grupo === g && !(g === "geral" && i.href === "/admin/configuracoes"));
        if (!doGrupo.length) return null;
        return (
          <div key={g} className="space-y-1">
            {GRUPOS[g] && <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted/80">{GRUPOS[g]}</div>}
            {doGrupo.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${itemAtivo(path, i) ? "bg-brand/15 text-gold" : "text-muted hover:bg-surface-2 hover:text-text"}`}
              >
                <i.icon className="size-4" /> {i.label}
              </Link>
            ))}
          </div>
        );
      })}
      <Link
        href="/admin/configuracoes"
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${path.startsWith("/admin/configuracoes") ? "bg-brand/15 text-gold" : "text-muted hover:bg-surface-2 hover:text-text"}`}
      >
        Configurações
      </Link>
    </nav>
  );
}

export function NavAdminInferior({ papel }: { papel: Papel }) {
  const path = usePathname();
  const atalhos = atalhosPara(papel);
  const noMenu = !atalhos.some((i) => itemAtivo(path, i));
  const itens = [...atalhos.map((i) => ({ href: i.href, label: i.curto ?? i.label, Icone: i.icon, on: itemAtivo(path, i) })), { href: "/admin/menu", label: "Menu", Icone: Menu, on: noMenu }];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      {itens.map(({ href, label, Icone, on }) => (
        <Link key={href} href={href} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${on ? "text-gold" : "text-muted"}`}>
          <Icone className="size-5" /> {label}
        </Link>
      ))}
    </nav>
  );
}
