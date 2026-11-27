"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/admin/bar/cardapio", rotulo: "Cardápio" },
  { href: "/admin/bar", rotulo: "Informações e horários" },
  { href: "/admin/bar/galeria", rotulo: "Galeria" },
];

export function AbasBar() {
  const path = usePathname();
  return (
    <nav className="card flex gap-1 p-1">
      {ABAS.map((a) => {
        const on = a.href === "/admin/bar" ? path === a.href : path.startsWith(a.href);
        return (
          <Link key={a.href} href={a.href} className={`flex-1 rounded-lg px-3 py-2 text-center text-sm font-semibold ${on ? "bg-brand text-white" : "text-muted hover:text-text"}`}>
            {a.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
