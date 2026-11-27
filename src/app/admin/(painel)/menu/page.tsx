import Link from "next/link";
import { ChevronRight, ExternalLink, LogOut } from "lucide-react";
import { exigirAdmin } from "@/lib/auth";
import { GRUPOS, itensPara, type Grupo } from "@/components/admin/itens-admin";
import { acaoSair } from "../../actions";

export const metadata = { title: "Menu" };

export default async function MenuAdmin() {
  const eu = await exigirAdmin();
  const itens = itensPara(eu.papel);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Menu</h1>
      {(["bar", "time", "geral"] as Grupo[]).map((g) => {
        const doGrupo = itens.filter((i) => i.grupo === g);
        if (!doGrupo.length) return null;
        return (
          <section key={g}>
            {GRUPOS[g] && <h2 className="mb-2 text-sm font-bold text-muted">{GRUPOS[g]}</h2>}
            <nav className="card divide-y divide-line">
              {doGrupo.map(({ href, label, icon: Icone }) => (
                <Link key={href} href={href} className="flex items-center gap-3 p-4 font-semibold hover:bg-surface-2">
                  <Icone className="size-4 text-gold" /> <span className="flex-1">{label}</span> <ChevronRight className="size-4 text-muted" />
                </Link>
              ))}
            </nav>
          </section>
        );
      })}
      <div className="card divide-y divide-line">
        <Link href="/" className="flex items-center gap-3 p-4 text-muted hover:text-text"><ExternalLink className="size-4" /> Site do bar</Link>
        <Link href="/time" className="flex items-center gap-3 p-4 text-muted hover:text-text"><ExternalLink className="size-4" /> Site do time</Link>
        <form action={acaoSair}>
          <button className="flex w-full items-center gap-3 p-4 text-muted hover:text-text"><LogOut className="size-4" /> Sair ({eu.nome})</button>
        </form>
      </div>
    </div>
  );
}
