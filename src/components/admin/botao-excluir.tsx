"use client";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import type { Estado } from "@/lib/form";

export function BotaoExcluir({ acao, pergunta, rotulo = "Excluir" }: { acao: () => Promise<Estado>; pergunta: string; rotulo?: string }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState("");
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pendente}
        className="btn-danger"
        onClick={() => {
          if (!confirm(pergunta)) return;
          iniciar(async () => {
            const r = await acao();
            if (r?.erro) setErro(r.erro);
          });
        }}
      >
        <Trash2 className="size-4" /> {pendente ? "Excluindo..." : rotulo}
      </button>
      {erro && <p className="max-w-sm text-sm text-loss">{erro}</p>}
    </div>
  );
}
