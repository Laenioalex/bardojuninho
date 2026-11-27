import { FormJogador, TituloAdmin } from "@/components/admin/formularios";

export const metadata = { title: "Novo jogador" };

export default function NovoJogador() {
  return (
    <>
      <TituloAdmin titulo="Novo jogador" voltar="/admin/jogadores" />
      <FormJogador />
    </>
  );
}
