"use client";

import { useActionState, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { acceptInvitation } from "./convite/actions";
import { inviteAccount } from "./admin/contas/actions";

async function authRequest(path: string, fields: Record<string, string> = {}) {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
  if (!response.ok) throw new Error("Solicitação recusada");
  return response.json();
}

type Mode = "login" | "invite" | "request-reset" | "reset" | "enroll" | "sign-out";

const labels: Record<Mode, string> = {
  login: "Entrar",
  invite: "Ativar conta",
  "request-reset": "Solicitar recuperação",
  reset: "Redefinir senha",
  enroll: "Configurar MFA",
  "sign-out": "Sair",
};

export function IdentityForm({ mode, destination }: { mode: Mode; destination?: string }) {
  const router = useRouter();
  const [stage, setStage] = useState<"form" | "challenge" | "confirm">("form");
  const [backup, setBackup] = useState(false);
  const [setup, setSetup] = useState<{ key: string; backupCodes: string[] }>();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const destinationQuery = destination ? "?destino=" + encodeURIComponent(destination) : "";

  function navigate(path: string) {
    router.replace(path);
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const field = (key: string) => String(data.get(key) ?? "");
    setPending(true);
    setMessage("");
    try {
      if (stage !== "form") {
        await authRequest(backup ? "two-factor/verify-backup-code" : "two-factor/verify-totp", { code: field("code") });
        navigate("/conta" + destinationQuery);
      } else if (mode === "login") {
        const response = await authRequest("sign-in/email", { email: field("email"), password: field("password") });
        if (response.twoFactorRedirect) setStage("challenge");
        else navigate("/conta" + destinationQuery);
      } else if (mode === "invite") {
        if (!await acceptInvitation(data)) throw new Error("Convite recusado");
        navigate("/entrar" + destinationQuery);
      } else if (mode === "request-reset") {
        await authRequest("request-password-reset", { email: field("email"), redirectTo: "/redefinir-senha" });
        setMessage("Se a conta estiver habilitada, o código ficará disponível no canal de recuperação.");
      } else if (mode === "reset") {
        await authRequest("reset-password", { token: field("code"), newPassword: field("password") });
        navigate("/entrar");
      } else if (mode === "enroll") {
        const { totpURI, backupCodes } = await authRequest("two-factor/enable", { password: field("password") });
        const key = new URL(totpURI).searchParams.get("secret");
        if (!key) throw new Error("Chave indisponível");
        setSetup({ key, backupCodes });
        setStage("confirm");
      } else {
        await authRequest("sign-out");
        navigate("/");
      }
    } catch {
      setMessage("Não foi possível concluir. Confira os dados e tente novamente.");
    } finally {
      setPending(false);
    }
  }

  const creatingPassword = mode === "invite" || mode === "reset";
  const showPassword = stage === "form" && (creatingPassword || mode === "login" || mode === "enroll");

  return (
    <form className="identity-form" method="post" onSubmit={submit} key={stage}>
      {setup && (
        <div>
          <p>Adicione esta chave ao aplicativo autenticador.</p>
          <p><code>{setup.key}</code></p>
          <p>Guarde os códigos de recuperação em local seguro.</p>
          <ul>{setup.backupCodes.map((code) => <li key={code}><code>{code}</code></li>)}</ul>
        </div>
      )}
      {stage === "form" && (mode === "login" || mode === "request-reset") && (
        <label>E-mail<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      )}
      {mode === "invite" && <label>Nome<input name="name" autoComplete="name" minLength={2} maxLength={120} required /></label>}
      {(mode === "invite" || mode === "reset" || stage !== "form") && (
        <label>
          {stage === "form" ? "Código" : backup ? "Código de recuperação" : "Código do autenticador"}
          <input name="code" autoComplete="one-time-code" maxLength={128} required />
        </label>
      )}
      {showPassword && (
        <label>
          {creatingPassword ? "Nova senha (mínimo de 12 caracteres)" : "Senha"}
          <input name="password" type="password" autoComplete={creatingPassword ? "new-password" : "current-password"}
            minLength={creatingPassword ? 12 : undefined} maxLength={128} required />
        </label>
      )}
      {stage === "challenge" && (
        <button className="text-button" type="button" onClick={() => setBackup(!backup)}>
          {backup ? "Usar aplicativo autenticador" : "Usar código de recuperação"}
        </button>
      )}
      <button className="action" disabled={pending}>{stage === "form" ? labels[mode] : "Confirmar código"}</button>
      <p role="status">{message}</p>
    </form>
  );
}

export function AdminInvitationForm() {
  const [code, invite, pending] = useActionState(inviteAccount, null);
  const [submitted, setSubmitted] = useState(false);
  return (
    <form className="identity-form" action={invite} onSubmit={() => setSubmitted(true)}>
      <label>E-mail do convidado<input name="email" type="email" maxLength={254} required /></label>
      <button className="action" disabled={pending}>Gerar convite</button>
      <p role="status">
        {code ? <>Código para /convite, válido por 24 h. <code>{code}</code></>
          : submitted && !pending ? "Não foi possível gerar o convite." : null}
      </p>
    </form>
  );
}
