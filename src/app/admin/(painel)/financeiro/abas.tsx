"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function AbasFinanceiro() {
  const path = usePathname();
  const mes = useSearchParams().get("mes");
  const q = mes ? `?mes=${mes}` : "";
  const aba = (href: string, rotulo: string) => (
    <Link
      href={href + q}
      className={`flex-1 rounded-lg px-3 py-2 text-center text-sm font-semibold ${path === href ? "bg-brand text-white" : "text-muted hover:text-text"}`}
    >
      {rotulo}
    </Link>
  );
  return (
    <nav className="card flex gap-1 p-1">
      {aba("/admin/financeiro", "Caixa")}
      {aba("/admin/financeiro/mensalidades", "Mensalidades")}
    </nav>
  );
}
