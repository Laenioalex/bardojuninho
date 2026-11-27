import Link from "next/link";
import type { ReactNode } from "react";
import type { Resultado } from "@/lib/stats";

const iniciais = (nome: string) =>
  nome
    .replace(/\b(fc|ec|sc|de|do|da|dos|das)\b/gi, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export function Escudo({ imagemId, nome, size = 40, nosso }: { imagemId?: number | null; nome: string; size?: number; nosso?: boolean }) {
  const src = nosso ? "/escudo.webp" : imagemId ? `/img/${imagemId}` : null;
  if (src)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={`Escudo ${nome}`} width={size} height={size} className="shrink-0 rounded-full bg-white/5 object-contain" style={{ width: size, height: size }} />
    );
  return (
    <span
      aria-label={`Escudo ${nome}`}
      className="grid shrink-0 place-items-center rounded-full border border-line bg-surface-2 font-display font-bold text-muted"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {iniciais(nome) || "?"}
    </span>
  );
}

export function Avatar({ fotoId, nome, numero, size = 44 }: { fotoId?: number | null; nome: string; numero?: number | null; size?: number }) {
  if (fotoId)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/img/${fotoId}`} alt={nome} width={size} height={size} className="shrink-0 rounded-full object-cover ring-2 ring-line" style={{ width: size, height: size }} />
    );
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-dark font-display font-bold text-white ring-2 ring-line"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {numero ?? iniciais(nome)}
    </span>
  );
}

const COR_RESULTADO: Record<Resultado, string> = {
  V: "bg-win text-black",
  E: "bg-draw text-black",
  D: "bg-loss text-white",
};

export function ResultadoBadge({ r, size = "md" }: { r: Resultado; size?: "sm" | "md" }) {
  const s = size === "sm" ? "size-5 text-[10px]" : "size-6 text-[11px]";
  return <span className={`grid place-items-center rounded-md font-bold ${s} ${COR_RESULTADO[r]}`} title={{ V: "Vitória", E: "Empate", D: "Derrota" }[r]}>{r}</span>;
}

export function Forma({ forma, links = true }: { forma: { id: number; r: Resultado }[]; links?: boolean }) {
  if (!forma.length) return <span className="text-sm text-muted">Sem jogos</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {forma.map((f) =>
        links ? (
          <Link key={f.id} href={`/time/jogos/${f.id}`}><ResultadoBadge r={f.r} /></Link>
        ) : (
          <ResultadoBadge key={f.id} r={f.r} />
        ),
      )}
    </div>
  );
}

export function Stat({ label, valor, sub, destaque }: { label: string; valor: ReactNode; sub?: ReactNode; destaque?: boolean }) {
  return (
    <div className={`card p-4 ${destaque ? "faixa" : ""}`}>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</div>
      <div className={`mt-1 font-display text-3xl font-bold ${destaque ? "text-gold" : ""}`}>{valor}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Secao({ titulo, acao, children, className = "" }: { titulo: string; acao?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="text-xl font-bold">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <div className="card border-dashed p-8 text-center text-sm text-muted">{children}</div>;
}

export function Barra({ valor, max, cor = "bg-brand" }: { valor: number; max: number; cor?: string }) {
  const pct = max > 0 ? Math.max(4, Math.round((valor / max) * 100)) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
      <div className={`h-full rounded-full ${cor}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function SeletorTemporada({ anos, atual, base, todas = true }: { anos: number[]; atual: number | null; base: string; todas?: boolean }) {
  const href = (a: number | null) => (a ? `${base}?temporada=${a}` : `${base}?temporada=todas`);
  return (
    <nav className="flex flex-wrap gap-1.5" aria-label="Temporada">
      {anos.map((a) => (
        <Link key={a} href={href(a)} className={`chip ${atual === a ? "border-gold bg-gold/10 text-gold" : "text-muted hover:text-text"}`}>
          {a}
        </Link>
      ))}
      {todas && (
        <Link href={href(null)} className={`chip ${atual === null ? "border-gold bg-gold/10 text-gold" : "text-muted hover:text-text"}`}>
          Todas
        </Link>
      )}
    </nav>
  );
}

/** Lê ?temporada= : número, "todas" (null) ou padrão = ano mais recente. */
export function temporadaDe(param: string | string[] | undefined, anos: number[]): number | null {
  const v = Array.isArray(param) ? param[0] : param;
  if (v === "todas") return null;
  const n = Number(v);
  return anos.includes(n) ? n : anos[0] ?? new Date().getFullYear();
}
