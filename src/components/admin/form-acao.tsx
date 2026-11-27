"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type { Estado } from "@/lib/form";

const Enviando = createContext(false);

/**
 * Formulário ligado a uma server action.
 * Envia manualmente (onSubmit) para o React 19 NÃO limpar os campos depois do envio:
 * se der erro de validação, o que a pessoa digitou continua lá.
 */
export function FormAcao({
  action,
  children,
  className = "space-y-4",
  limparAoSalvar,
}: {
  action: (s: Estado, fd: FormData) => Promise<Estado>;
  children: ReactNode;
  className?: string;
  limparAoSalvar?: boolean;
}) {
  const [estado, enviar, pendente] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado?.ok && limparAoSalvar) ref.current?.reset();
  }, [estado, limparAoSalvar]);

  function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => enviar(fd));
  }

  return (
    // `action` garante envio seguro (POST para a server action) mesmo antes do JavaScript carregar:
    // sem ele, um clique cedo demais enviaria os campos (até a senha) no endereço da página.
    // Com o JavaScript ativo, `onSubmit` assume e evita que o React limpe os campos.
    <form ref={ref} action={enviar} onSubmit={aoEnviar} className={className}>
      <Enviando.Provider value={pendente}>{children}</Enviando.Provider>
      <Aviso estado={estado} />
    </form>
  );
}

export function Aviso({ estado }: { estado: Estado }) {
  if (estado?.erro) return <p role="alert" className="rounded-lg border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">{estado.erro}</p>;
  if (estado?.ok) return <p role="status" className="rounded-lg border border-win/40 bg-win/10 px-3 py-2 text-sm text-win">{estado.ok}</p>;
  return null;
}

export function Enviar({ children = "Salvar", className = "btn-primary" }: { children?: ReactNode; className?: string }) {
  const pendente = useContext(Enviando);
  return (
    <button type="submit" disabled={pendente} className={className}>
      {pendente && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Campo({ label, children, dica, className = "" }: { label: string; children: ReactNode; dica?: string; className?: string }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label className="block">{label}</label>
      {children}
      {dica && <p className="text-xs text-muted">{dica}</p>}
    </div>
  );
}
