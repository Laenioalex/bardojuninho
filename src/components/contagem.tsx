"use client";
import { useEffect, useState } from "react";

/** Contagem regressiva até uma hora de parede de Brasília. */
export function Contagem({ minutosIniciais }: { minutosIniciais: number }) {
  const [inicio] = useState(() => Date.now());
  const [agora, setAgora] = useState(inicio);
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const min = minutosIniciais - Math.floor((agora - inicio) / 60_000);
  if (min <= 0) return <span className="font-display text-2xl font-bold text-gold">É hoje! Bola rolando</span>;
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  const bloco = (v: number, l: string) => (
    <div className="min-w-14 rounded-xl border border-line bg-bg/60 px-2 py-2 text-center">
      <div className="font-display text-3xl font-bold tabular-nums">{String(v).padStart(2, "0")}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted">{l}</div>
    </div>
  );
  return (
    <div className="flex gap-2">
      {bloco(d, "dias")}
      {bloco(h, "horas")}
      {bloco(m, "min")}
    </div>
  );
}
