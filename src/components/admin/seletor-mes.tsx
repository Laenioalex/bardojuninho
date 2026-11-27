import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { competenciaAnterior, nomeCompetencia } from "@/lib/financeiro";
import { agoraLocal } from "@/lib/format";

/** Lê ?mes=YYYY-MM; padrão = mês atual. */
export function mesDe(v: string | undefined) {
  return v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : agoraLocal().slice(0, 7);
}

export function SeletorMes({ mes, base }: { mes: string; base: string }) {
  const atual = agoraLocal().slice(0, 7);
  const proximo = competenciaAnterior(mes, -1);
  return (
    <div className="flex items-center gap-2">
      <Link href={`${base}?mes=${competenciaAnterior(mes)}`} className="btn-ghost size-9 p-0" aria-label="Mês anterior">
        <ChevronLeft className="size-4" />
      </Link>
      <span className="min-w-24 text-center font-display text-xl font-bold uppercase">{nomeCompetencia(mes)}</span>
      <Link href={`${base}?mes=${proximo}`} className="btn-ghost size-9 p-0" aria-label="Próximo mês">
        <ChevronRight className="size-4" />
      </Link>
      {mes !== atual && (
        <Link href={`${base}?mes=${atual}`} className="text-xs text-gold hover:underline">
          Hoje
        </Link>
      )}
    </div>
  );
}
