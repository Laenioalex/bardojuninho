import { Trash2 } from "lucide-react";
import { fotosGaleria } from "@/lib/queries-bar";
import { Campo, Enviar, FormAcao } from "@/components/admin/form-acao";
import { ImagemInput } from "@/components/admin/imagem-input";
import { Vazio } from "@/components/ui";
import { adicionarFoto, excluirFoto } from "../actions";

export default async function Galeria() {
  const fotos = await fotosGaleria();
  return (
    <div className="space-y-6">
      <FormAcao action={adicionarFoto} limparAoSalvar className="card grid gap-4 p-5 sm:grid-cols-[auto_1fr_auto] sm:items-end">
        <ImagemInput redondo={false} livre rotulo="Nova foto" />
        <Campo label="Legenda (opcional)"><input name="legenda" maxLength={120} placeholder="Ex.: Torneio de bocha de sábado" /></Campo>
        <Enviar>Adicionar</Enviar>
      </FormAcao>
      <p className="text-xs text-muted">Fotos do ambiente, da sinuca, da bocha, dos lanches e da galera. Elas aparecem na seção “O clima do bar” da página inicial.</p>
      {fotos.length === 0 ? (
        <Vazio>Nenhuma foto ainda.</Vazio>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {fotos.map((f) => (
            <figure key={f.id} className="card overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/img/${f.imagemId}`} alt={f.legenda ?? ""} className="aspect-square w-full object-cover" />
              <figcaption className="flex items-center justify-between gap-2 p-2 text-xs">
                <span className="truncate text-muted">{f.legenda || "Sem legenda"}</span>
                <form action={excluirFoto.bind(null, f.id)}>
                  <button className="btn-ghost px-2 py-1" aria-label="Excluir foto"><Trash2 className="size-3.5 text-loss" /></button>
                </form>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
