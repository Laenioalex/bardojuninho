import type { ReactNode } from "react";

/** Markdown mínimo e seguro: #, ##, ###, listas "-", "1.", **negrito**, parágrafos. Sem HTML bruto. */
function inline(t: string): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*)/g).map((parte, i) =>
    parte.startsWith("**") && parte.endsWith("**") ? <strong key={i} className="text-text">{parte.slice(2, -2)}</strong> : parte,
  );
}

export function Markdown({ texto }: { texto: string }) {
  const blocos: ReactNode[] = [];
  const linhas = texto.replace(/\r/g, "").split("\n");
  let lista: { ordenada: boolean; itens: string[] } | null = null;
  let par: string[] = [];

  const fecharPar = () => {
    if (par.length) blocos.push(<p key={blocos.length} className="leading-relaxed text-text/85">{inline(par.join(" "))}</p>);
    par = [];
  };
  const fecharLista = () => {
    if (!lista) return;
    const Tag = lista.ordenada ? "ol" : "ul";
    blocos.push(
      <Tag key={blocos.length} className={`space-y-1 pl-5 text-text/85 ${lista.ordenada ? "list-decimal" : "list-disc"} marker:text-gold`}>
        {lista.itens.map((it, i) => <li key={i}>{inline(it)}</li>)}
      </Tag>,
    );
    lista = null;
  };

  for (const l of linhas) {
    const t = l.trim();
    const h = t.match(/^(#{1,3})\s+(.*)$/);
    const ul = t.match(/^[-*]\s+(.*)$/);
    const ol = t.match(/^\d+[.)]\s+(.*)$/);
    if (!t) {
      fecharPar();
      fecharLista();
    } else if (h) {
      fecharPar();
      fecharLista();
      const n = h[1].length;
      const cls = n === 1 ? "text-2xl text-gold mt-6" : n === 2 ? "text-xl mt-5" : "text-base mt-4 text-gold";
      const Tag = (["h2", "h3", "h4"] as const)[n - 1];
      blocos.push(<Tag key={blocos.length} className={`font-display font-bold uppercase ${cls}`}>{inline(h[2])}</Tag>);
    } else if (ul || ol) {
      fecharPar();
      const ordenada = !!ol;
      if (lista && lista.ordenada !== ordenada) fecharLista();
      lista ??= { ordenada, itens: [] };
      lista.itens.push((ul ?? ol)![1]);
    } else {
      fecharLista();
      par.push(t);
    }
  }
  fecharPar();
  fecharLista();
  return <div className="space-y-3 [&>*:first-child]:mt-0">{blocos}</div>;
}
