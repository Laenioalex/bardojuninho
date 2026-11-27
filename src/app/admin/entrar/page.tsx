import { redirect } from "next/navigation";
import { sessaoAtual } from "@/lib/auth";
import { acaoEntrar } from "../actions";
import { Campo, Enviar, FormAcao } from "@/components/admin/form-acao";

export const metadata = { title: "Entrar", robots: { index: false } };

export default async function Entrar() {
  if (await sessaoAtual()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="card faixa w-full max-w-sm p-6">
        <div className="mb-6 flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/escudo.webp" alt="" className="size-20 rounded-full object-contain" />
          <h1 className="mt-3 text-2xl font-extrabold">Área do admin</h1>
          <p className="text-sm text-muted">Bar do Juninho FC</p>
        </div>
        <FormAcao action={acaoEntrar}>
          <Campo label="E-mail">
            <input name="email" type="email" autoComplete="username" required autoFocus />
          </Campo>
          <Campo label="Senha">
            <input name="senha" type="password" autoComplete="current-password" required />
          </Campo>
          <Enviar className="btn-primary w-full">Entrar</Enviar>
        </FormAcao>
      </div>
    </main>
  );
}
